import { PLUGINS, loadSettings, translator } from './settings.js'

const form = document.querySelector('form')
document.getElementById('plugins').append(
  ...PLUGINS.map((name) => {
    const label = document.createElement('label')
    const input = Object.assign(document.createElement('input'), { type: 'checkbox', name: 'plugins', value: name })
    const text = document.createElement('span')
    text.dataset.t = name
    label.append(input, text)
    return label
  }),
)

async function draw() {
  const settings = await loadSettings()
  const t = translator(settings.language)
  document.documentElement.lang = settings.language
  document.documentElement.dir = settings.language === 'fa' ? 'rtl' : 'ltr'
  document.documentElement.style.colorScheme = settings.theme === 'auto' ? '' : settings.theme
  for (const el of document.querySelectorAll('[data-t]')) el.textContent = t(el.dataset.t)
  for (const name of ['enable', 'centered', 'refresh', 'folders']) form[name].checked = settings[name]
  for (const input of form.plugins) input.checked = settings.plugins.includes(input.value)
  form.theme.value = settings.theme
  form.language.value = settings.language
  document.getElementById('count').textContent = `${settings.plugins.length.toLocaleString(settings.language)} ${t('on')}`
  document.getElementById('options').disabled = !settings.enable
}

form.onchange = async ({ target: { name, type, checked, value } }) => {
  const next = name === 'plugins' ? [...form.plugins].filter((i) => i.checked).map((i) => i.value) : type === 'checkbox' ? checked : value
  await chrome.storage.local.set({ [name]: next })
  draw()
}
document.getElementById('reset').onclick = async () => {
  await chrome.storage.local.clear()
  draw()
}
document.querySelector('#access button').onclick = () => chrome.tabs.create({ url: `chrome://extensions/?id=${chrome.runtime.id}` })
chrome.extension.isAllowedFileSchemeAccess().then((allowed) => (document.getElementById('access').hidden = allowed))
draw()
