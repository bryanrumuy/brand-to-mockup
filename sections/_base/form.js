'use strict';

/**
 * Shared form-field markup for contact variants.
 * field: { name, label, type: text|tel|email|textarea|select|choice, options[], placeholder, hint, autocomplete, required, wide }
 */
function renderField(field, ctx, idPrefix) {
  const { esc } = ctx;
  const id = `${idPrefix}-${field.name}`;
  const req = field.required ? ' required' : '';
  const hintId = field.hint ? `${id}-hint` : '';
  const described = hintId ? ` aria-describedby="${hintId}"` : '';
  const hint = field.hint ? `<span class="field__hint" id="${hintId}">${esc(field.hint)}</span>` : '';
  const auto = field.autocomplete ? ` autocomplete="${esc(field.autocomplete)}"` : '';
  const wide = field.wide ? ' field--wide' : '';

  if (field.type === 'choice') {
    const opts = field.options.map((opt, i) => `
        <label class="choice__opt"><input type="radio" name="${esc(field.name)}" value="${esc(opt)}"${i === 0 && field.required ? ' required' : ''}><span>${esc(opt)}</span></label>`).join('');
    return `<fieldset class="choice field${wide}"${described}><legend>${esc(field.label)}</legend>${opts}${hint}</fieldset>`;
  }

  let control;
  if (field.type === 'textarea') {
    control = `<textarea class="field__input" id="${id}" name="${esc(field.name)}" rows="4"${req}${described}${auto}></textarea>`;
  } else if (field.type === 'select') {
    // A placeholder ("Select") keeps the first real option from looking pre-chosen.
    const first = field.placeholder ? `<option value="" disabled selected>${esc(field.placeholder)}</option>` : '';
    const opts = first + field.options.map((opt) => `<option>${esc(opt)}</option>`).join('');
    control = `<span class="field__select"><select class="field__input" id="${id}" name="${esc(field.name)}"${req}${described}>${opts}</select></span>`;
  } else {
    const type = ['text', 'tel', 'email', 'date'].includes(field.type) ? field.type : 'text';
    control = `<input class="field__input" id="${id}" name="${esc(field.name)}" type="${type}"${req}${described}${auto}>`;
  }
  return `<div class="field${wide}"><label class="field__label" for="${id}">${esc(field.label)}</label>${control}${hint}</div>`;
}

/** Demo notice + hidden result message. */
function renderDemoFooter(form, ctx) {
  const { esc } = ctx;
  return `<p class="form-notice">${esc(form.demoNotice)}</p>
      <div class="form-result" data-form-result role="status" tabindex="-1" hidden>${esc(form.demoResult)}</div>`;
}

module.exports = { renderField, renderDemoFooter };
