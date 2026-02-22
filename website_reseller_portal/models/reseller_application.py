# -*- coding: utf-8 -*-
from odoo import models, fields, api, _
from odoo.exceptions import ValidationError, UserError


class ResellerApplication(models.Model):
    _name = 'reseller.application'
    _description = 'Richiesta Rivenditore'
    _inherit = ['mail.thread', 'mail.activity.mixin']
    _order = 'create_date desc'
    _rec_name = 'company_name'

    # ── Dati anagrafici ─────────────────────────────────────────────────────

    name = fields.Char(
        string='Nome Referente',
        required=True,
        tracking=True,
    )
    email = fields.Char(
        string='Email',
        required=True,
        tracking=True,
    )
    phone = fields.Char(
        string='Telefono',
        tracking=True,
    )
    company_name = fields.Char(
        string='Ragione Sociale',
        required=True,
        tracking=True,
    )
    vat = fields.Char(
        string='P.IVA / Codice Fiscale',
        tracking=True,
    )
    website_url = fields.Char(
        string='Sito Web',
    )

    # ── Indirizzo ────────────────────────────────────────────────────────────

    street = fields.Char(string='Indirizzo')
    zip = fields.Char(string='CAP')
    city = fields.Char(string='Città')
    state_id = fields.Many2one(
        'res.country.state',
        string='Provincia',
        domain="[('country_id', '=', country_id)]",
    )
    country_id = fields.Many2one(
        'res.country',
        string='Paese',
        default=lambda self: self.env.ref('base.it', raise_if_not_found=False),
    )

    # ── Dati richiesta ───────────────────────────────────────────────────────

    notes = fields.Text(
        string='Descrizione Attività / Note',
        help='Breve descrizione dell\'attività commerciale e motivazione della richiesta',
    )
    rejection_reason = fields.Text(
        string='Motivo Rifiuto',
        tracking=True,
    )
    accept_terms = fields.Boolean(
        string='Termini e Condizioni Accettati',
        default=False,
    )

    # ── Stato e relazioni ────────────────────────────────────────────────────

    state = fields.Selection(
        selection=[
            ('draft', 'In Attesa'),
            ('approved', 'Approvato'),
            ('rejected', 'Rifiutato'),
        ],
        string='Stato',
        default='draft',
        required=True,
        tracking=True,
        index=True,
    )
    partner_id = fields.Many2one(
        'res.partner',
        string='Partner Collegato',
        ondelete='set null',
        copy=False,
    )
    pricelist_id = fields.Many2one(
        'product.pricelist',
        string='Listino Prezzi Rivenditori',
        help='Listino da assegnare al rivenditore una volta approvato',
    )
    website_id = fields.Many2one(
        'website',
        string='Sito Web',
        default=lambda self: self.env['website'].get_current_website(),
    )

    # ── Campi calcolati ──────────────────────────────────────────────────────

    color = fields.Integer(
        string='Colore',
        compute='_compute_color',
    )

    @api.depends('state')
    def _compute_color(self):
        color_map = {'draft': 3, 'approved': 10, 'rejected': 1}
        for rec in self:
            rec.color = color_map.get(rec.state, 0)

    # ── Vincoli ──────────────────────────────────────────────────────────────

    @api.constrains('email')
    def _check_email(self):
        for rec in self:
            if rec.email and '@' not in rec.email:
                raise ValidationError(_("L'indirizzo email non è valido."))

    # ── Azioni ───────────────────────────────────────────────────────────────

    def action_approve(self):
        """
        Approva la richiesta:
        1. Crea / aggiorna il partner aziendale
        2. Crea il contatto referente
        3. Assegna il listino prezzi rivenditori
        4. Crea un utente portale se non esiste
        5. Invia email di approvazione con link di accesso
        """
        for rec in self:
            if rec.state != 'draft':
                raise UserError(_("Solo le richieste in attesa possono essere approvate."))

            # 1. Prepara i valori del partner
            pricelist_id = rec.pricelist_id or self.env['product.pricelist'].search(
                [('is_reseller_pricelist', '=', True)], limit=1
            )

            partner_vals = {
                'name': rec.company_name,
                'is_company': True,
                'email': rec.email,
                'phone': rec.phone,
                'vat': rec.vat,
                'street': rec.street,
                'zip': rec.zip,
                'city': rec.city,
                'state_id': rec.state_id.id,
                'country_id': rec.country_id.id,
                'website': rec.website_url,
                'is_reseller': True,
                'reseller_state': 'approved',
            }
            if pricelist_id:
                partner_vals['property_product_pricelist'] = pricelist_id.id

            # 2. Crea o aggiorna il partner aziendale
            if rec.partner_id:
                rec.partner_id.write(partner_vals)
                company_partner = rec.partner_id
            else:
                company_partner = self.env['res.partner'].sudo().create(partner_vals)
                rec.partner_id = company_partner

            # 3. Crea o aggiorna il contatto referente
            contact_partner = self.env['res.partner'].sudo().search([
                ('email', '=', rec.email),
                ('parent_id', '=', company_partner.id),
            ], limit=1)
            if not contact_partner:
                contact_partner = self.env['res.partner'].sudo().create({
                    'name': rec.name,
                    'email': rec.email,
                    'phone': rec.phone,
                    'parent_id': company_partner.id,
                    'type': 'contact',
                    'is_reseller': True,
                    'reseller_state': 'approved',
                })

            # 4. Crea utente portale se non esiste
            existing_user = self.env['res.users'].sudo().search(
                [('login', '=', rec.email)], limit=1
            )
            if not existing_user:
                portal_user = self.env['res.users'].sudo().create({
                    'name': rec.name,
                    'login': rec.email,
                    'email': rec.email,
                    'partner_id': contact_partner.id,
                    'groups_id': [(4, self.env.ref('base.group_portal').id)],
                })
                # Invia email con link di impostazione password
                portal_user.sudo().action_reset_password()
            else:
                # Aggiorna il partner dell'utente esistente
                existing_user.sudo().write({
                    'partner_id': contact_partner.id,
                })
                existing_user.partner_id.write({
                    'is_reseller': True,
                    'reseller_state': 'approved',
                })

            # 5. Aggiorna lo stato
            rec.state = 'approved'

            # 6. Invia email di approvazione
            template = self.env.ref(
                'website_reseller_portal.mail_template_reseller_approved',
                raise_if_not_found=False,
            )
            if template:
                template.sudo().send_mail(rec.id, force_send=True)

    def action_reject(self):
        """Apre il wizard per inserire il motivo del rifiuto."""
        return {
            'type': 'ir.actions.act_window',
            'name': _('Motivo Rifiuto'),
            'res_model': 'reseller.reject.wizard',
            'view_mode': 'form',
            'target': 'new',
            'context': {'default_application_id': self.id},
        }

    def action_reset_to_draft(self):
        """Riporta la richiesta in stato 'In Attesa'."""
        for rec in self:
            if rec.state == 'rejected':
                rec.write({'state': 'draft', 'rejection_reason': False})

    def _notify_admin_new_application(self):
        """
        Notifica gli amministratori di una nuova richiesta rivenditore.
        Chiamata dal controller dopo la creazione del record.
        """
        template = self.env.ref(
            'website_reseller_portal.mail_template_reseller_new_application',
            raise_if_not_found=False,
        )
        if template:
            template.sudo().send_mail(self.id, force_send=True)
