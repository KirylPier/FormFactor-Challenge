const $ = selector => document.querySelector(selector);
const { ui, situations, languages } = appContext;
const client = $('#client'), time = $('#time'), copy = $('#copy');
const preview = $('article'), feedback = $('[role=status]');
let language = appContext.defaultLanguage;
let current;
let revision = 0;
let nameTouched = false;
const namePattern = /^[\p{Script=Latin}\p{Script=Cyrillic}]+(?:[ '’ʼ-][\p{Script=Latin}\p{Script=Cyrillic}]+)*$/u;

$('label span').textContent = ui.name;
$('label:last-child span').textContent = ui.time;
$('#copy span').textContent = ui.copy;

const icons = [
  '<circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/>',
  '<path d="M20 5c-2-2-6-2-8 1-2-3-6-3-8-1-3 3-2 7 0 9l8 7 8-7c2-2 3-6 0-9Z M3 12h5l2-3 3 6 2-3h6"/>',
  '<path d="M3 11a9 9 0 1 1 3 8M3 5v6h6M12 7v5l3 2"/>'
];

function option(group, label, active, select, icon) {
  const button = document.createElement('button');
  if (icon) button.innerHTML = '<i aria-hidden="true"><svg viewBox="0 0 24 24">' + icon + '</svg></i>';
  button.append(label);
  button.setAttribute('aria-pressed', active);
  group.append(button);
  button.onclick = () => {
    if (button.getAttribute('aria-pressed') === 'true') return;
    for (const other of group.children) other.setAttribute('aria-pressed', other === button);
    select();
    render();
  };
}

languages.forEach(code => option($('#languages'), code, code === language, () => {
  language = code;
}));
situations.forEach((item, index) => option($('#choices'), item.label, false, () => {
  current = item;
  $('#hint').hidden = true;
  nameTouched = false;
  $('section').hidden = false;
  client.value = time.value = '';
  time.parentElement.hidden = !item.requiresTime;
  time.required = item.requiresTime;
}, icons[index]));

function render() {
  if (!current) return;
  revision++;
  feedback.textContent = '';
  const name = client.value.trim();
  const validName = namePattern.test(name.normalize('NFC'));
  const showNameError = nameTouched && document.activeElement !== client && !validName;
  client.setAttribute('aria-invalid', showNameError);
  $('#name-error').textContent = showNameError ? ui.nameError : '';
  const validTime = !current.requiresTime || /^([01]\d|2[0-3]):[0-5]\d$/.test(time.value);
  const invalid = document.activeElement !== time && !!time.value && !validTime;
  time.setAttribute('aria-invalid', invalid);
  $('#error').textContent = invalid ? ui.timeError : '';
  preview.lang = language.toLowerCase();
  preview.textContent = current[language].replace(/\[Имя\]|\[Время\]/g, token =>
    (token === '[Имя]' ? name : time.value) || token);
  copy.disabled = !validName || !validTime;
}
client.oninput = time.oninput = render;
client.onfocus = time.onfocus = time.onblur = render;
client.onblur = () => {
  nameTouched = true;
  render();
};

copy.onclick = async () => {
  const version = ++revision;
  feedback.textContent = '';
  let success = false;
  try {
    await navigator.clipboard.writeText(preview.textContent);
    success = true;
  } catch {
    // Keep the preview selectable when clipboard access is blocked.
  }
  if (version !== revision) return;
  feedback.classList.toggle('ok', success);
  feedback.textContent = success ? ui.success : ui.failure;
};
