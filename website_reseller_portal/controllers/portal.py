# -*- coding: utf-8 -*-
import logging
from odoo import http, _
from odoo.http import request
from odoo.addons.portal.controllers.portal import CustomerPortal, pager as portal_pager
from odoo.addons.website_sale.controllers.main import WebsiteSale

_logger = logging.getLogger(__name__)


class ResellerPortalController(http.Controller):
    """Controller per le pagine pubbliche del portale rivenditori."""

    # ── Registrazione ────────────────────────────────────────────────────────

    @http.route('/resellers/register', type='http', auth='public', website=True, sitemap=True)
    def reseller_register(self, **kwargs):
        """Mostra e gestisce il form di registrazione rivenditore."""
        env = request.env

        # Se l'utente è già un rivenditore approvato, reindirizza al portale
        if not request.env.user._is_public():
            partner = request.env.user.partner_id.sudo()
            if partner.is_reseller and partner.reseller_state == 'approved':
                return request.redirect('/my/reseller')
            if partner.is_reseller and partner.reseller_state == 'draft':
                return request.redirect('/resellers/pending')

        countries = env['res.country'].sudo().search([])
        italy = env.ref('base.it', raise_if_not_found=False)
        italy_states = env['res.country.state'].sudo().search(
            [('country_id', '=', italy.id if italy else False)]
        )

        values = {
            'countries': countries,
            'italy_states': italy_states,
            'default_country': italy,
            'errors': {},
            'form_data': {},
            'page_name': 'reseller_register',
        }
        return request.render('website_reseller_portal.reseller_registration_page', values)

    @http.route('/resellers/register/submit', type='http', auth='public',
                website=True, methods=['POST'], csrf=True)
    def reseller_register_submit(self, **post):
        """Processa l'invio del form di registrazione."""
        errors = {}
        env = request.env

        # ── Validazione campi obbligatori ────────────────────────────────────
        required_fields = {
            'name': 'Nome Referente',
            'email': 'Email',
            'company_name': 'Ragione Sociale',
        }
        for field, label in required_fields.items():
            if not post.get(field, '').strip():
                errors[field] = _("Il campo '%s' è obbligatorio.") % label

        if not post.get('accept_terms'):
            errors['accept_terms'] = _("Devi accettare i termini e le condizioni.")

        email = post.get('email', '').strip().lower()
        if email and '@' not in email:
            errors['email'] = _("Inserisci un indirizzo email valido.")

        # ── Controlla duplicati ──────────────────────────────────────────────
        if not errors:
            existing = env['reseller.application'].sudo().search([
                ('email', '=', email),
                ('state', 'in', ['draft', 'approved']),
            ], limit=1)
            if existing:
                if existing.state == 'approved':
                    errors['email'] = _("Esiste già un account rivenditore per questa email.")
                else:
                    errors['email'] = _("È già presente una richiesta in attesa per questa email.")

        # ── Se ci sono errori, rimostra il form ──────────────────────────────
        if errors:
            countries = env['res.country'].sudo().search([])
            italy = env.ref('base.it', raise_if_not_found=False)
            italy_states = env['res.country.state'].sudo().search(
                [('country_id', '=', italy.id if italy else False)]
            )
            selected_country = env['res.country'].sudo().browse(
                int(post.get('country_id', 0))
            ) if post.get('country_id') else italy

            return request.render('website_reseller_portal.reseller_registration_page', {
                'countries': countries,
                'italy_states': italy_states,
                'default_country': italy,
                'selected_country': selected_country,
                'errors': errors,
                'form_data': post,
                'page_name': 'reseller_register',
            })

        # ── Crea la richiesta ────────────────────────────────────────────────
        country_id = int(post.get('country_id', 0)) or (italy.id if italy else False)
        state_id = int(post.get('state_id', 0)) or False

        # Cerca il listino predefinito per i rivenditori
        default_pricelist = env['product.pricelist'].sudo().search(
            [('is_reseller_pricelist', '=', True)], limit=1
        )

        application_vals = {
            'name': post.get('name', '').strip(),
            'email': email,
            'phone': post.get('phone', '').strip(),
            'company_name': post.get('company_name', '').strip(),
            'vat': post.get('vat', '').strip(),
            'website_url': post.get('website_url', '').strip(),
            'street': post.get('street', '').strip(),
            'zip': post.get('zip', '').strip(),
            'city': post.get('city', '').strip(),
            'state_id': state_id,
            'country_id': country_id,
            'notes': post.get('notes', '').strip(),
            'accept_terms': bool(post.get('accept_terms')),
            'pricelist_id': default_pricelist.id if default_pricelist else False,
            'website_id': request.website.id,
        }

        # Se l'utente è già loggato, collega il suo partner
        if not request.env.user._is_public():
            application_vals['partner_id'] = request.env.user.partner_id.id
            # Marca il partner come rivenditore in attesa
            request.env.user.partner_id.sudo().write({
                'is_reseller': True,
                'reseller_state': 'draft',
            })

        application = env['reseller.application'].sudo().create(application_vals)

        # Notifica admin
        application._notify_admin_new_application()

        return request.redirect('/resellers/thankyou')

    # ── Pagine di stato ──────────────────────────────────────────────────────

    @http.route('/resellers/thankyou', type='http', auth='public', website=True, sitemap=False)
    def reseller_thankyou(self, **kwargs):
        """Pagina di conferma dopo la registrazione."""
        return request.render('website_reseller_portal.reseller_thankyou_page', {
            'page_name': 'reseller_thankyou',
        })

    @http.route('/resellers/pending', type='http', auth='user', website=True, sitemap=False)
    def reseller_pending(self, **kwargs):
        """Pagina per i rivenditori in attesa di approvazione."""
        partner = request.env.user.partner_id.sudo()
        application = request.env['reseller.application'].sudo().search(
            [('email', '=', partner.email), ('state', '=', 'draft')],
            order='create_date desc',
            limit=1,
        )
        return request.render('website_reseller_portal.reseller_pending_page', {
            'application': application,
            'page_name': 'reseller_pending',
        })


class ResellerCustomerPortal(CustomerPortal):
    """Estende il portale cliente con la sezione rivenditore."""

    def _prepare_home_portal_values(self, counters):
        values = super()._prepare_home_portal_values(counters)
        partner = request.env.user.partner_id.sudo()
        if partner.is_reseller:
            values['is_reseller'] = True
            values['reseller_state'] = partner.reseller_state
        return values

    @http.route('/my/reseller', type='http', auth='user', website=True, sitemap=False)
    def portal_my_reseller(self, **kwargs):
        """Dashboard rivenditore nel portale personale."""
        partner = request.env.user.partner_id.sudo()

        if not partner.is_reseller:
            return request.redirect('/resellers/register')

        if partner.reseller_state == 'draft':
            return request.redirect('/resellers/pending')

        if partner.reseller_state == 'rejected':
            return request.render('website_reseller_portal.reseller_rejected_page', {
                'page_name': 'reseller_rejected',
            })

        # Recupera il listino prezzi assegnato
        pricelist = partner.property_product_pricelist

        values = {
            'partner': partner,
            'pricelist': pricelist,
            'page_name': 'reseller_dashboard',
        }
        return request.render('website_reseller_portal.reseller_portal_dashboard', values)


class ResellerWebsiteSale(WebsiteSale):
    """Override del controller shop per aggiungere il contesto rivenditore."""

    def _get_reseller_context(self):
        """Restituisce il contesto rivenditore per i template."""
        if request.env.user._is_public():
            return {
                'is_approved_reseller': False,
                'is_pending_reseller': False,
                'is_logged_in': False,
            }
        partner = request.env.user.partner_id.sudo()
        return {
            'is_approved_reseller': partner.is_reseller and partner.reseller_state == 'approved',
            'is_pending_reseller': partner.is_reseller and partner.reseller_state == 'draft',
            'is_logged_in': True,
        }

    @http.route()
    def shop(self, page=0, category=None, search='', min_price=0.0, max_price=0.0, ppg=False, **post):
        response = super().shop(
            page=page, category=category, search=search,
            min_price=min_price, max_price=max_price, ppg=ppg, **post
        )
        if hasattr(response, 'qcontext'):
            response.qcontext.update(self._get_reseller_context())
        return response

    @http.route()
    def product(self, product, category='', search='', **kwargs):
        response = super().product(product, category=category, search=search, **kwargs)
        if hasattr(response, 'qcontext'):
            response.qcontext.update(self._get_reseller_context())
        return response
