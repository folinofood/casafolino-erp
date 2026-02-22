/** @odoo-module **/
/**
 * Casafolino - Website Reseller Portal
 * Frontend JavaScript per il form di registrazione rivenditore
 */

document.addEventListener('DOMContentLoaded', function () {

    // ── Form di Registrazione ─────────────────────────────────────────────

    const form = document.getElementById('resellerRegistrationForm');
    if (!form) return;

    const submitBtn = document.getElementById('resellerSubmitBtn');

    // Aggiunge stato di caricamento al submit
    form.addEventListener('submit', function (e) {
        if (!form.checkValidity()) return;

        form.classList.add('submitting');
        if (submitBtn) {
            submitBtn.disabled = true;
            const originalText = submitBtn.innerHTML;
            submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status"></span>Invio in corso...';
            // Ripristina dopo 15s come fallback
            setTimeout(function () {
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalText;
                form.classList.remove('submitting');
            }, 15000);
        }
    });

    // ── Filtro province in base al paese selezionato ──────────────────────

    const countrySelect = document.getElementById('country_id');
    const stateSelect   = document.getElementById('state_id');

    if (countrySelect && stateSelect) {
        const italyId = countrySelect.querySelector('option[selected]')?.value;

        countrySelect.addEventListener('change', function () {
            const selectedId = this.value;
            // Mostra/nascondi il campo provincia (rilevante solo per l'Italia)
            const stateGroup = stateSelect.closest('.col-md-4');
            if (stateGroup) {
                stateGroup.style.display = (selectedId === italyId) ? '' : 'none';
            }
        });

        // Esegui subito al caricamento
        const stateGroup = stateSelect.closest('.col-md-4');
        if (stateGroup && countrySelect.value !== italyId) {
            stateGroup.style.display = 'none';
        }
    }

    // ── Validazione in tempo reale ────────────────────────────────────────

    const emailInput = document.getElementById('email');
    if (emailInput) {
        emailInput.addEventListener('blur', function () {
            const val = this.value.trim();
            if (val && !val.includes('@')) {
                this.classList.add('is-invalid');
                let feedback = this.nextElementSibling;
                if (!feedback || !feedback.classList.contains('invalid-feedback')) {
                    feedback = document.createElement('div');
                    feedback.className = 'invalid-feedback';
                    this.parentNode.insertBefore(feedback, this.nextSibling);
                }
                feedback.textContent = 'Inserisci un indirizzo email valido.';
            } else {
                this.classList.remove('is-invalid');
            }
        });
    }

    // ── Smooth scroll verso errori ────────────────────────────────────────

    const firstError = form.querySelector('.is-invalid');
    if (firstError) {
        firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
        firstError.focus();
    }

});
