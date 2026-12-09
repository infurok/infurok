const values = { a: '4', b: '9', c: 'пусто' }
const steps = [
  () => {
    values.c = values.a
    values.a = 'пусто'
  },
  () => {
    values.a = values.b
    values.b = 'пусто'
  },
  () => {
    values.b = values.c
    values.c = 'пусто'
  },
]
const captions = [
  'Шаг 1. Содержимое A сохранено в C.',
  'Шаг 2. Содержимое B перешло в A.',
  'Шаг 3. Стаканы A и B поменялись местами.',
]

const cupA = document.getElementById('cup-a')
const cupB = document.getElementById('cup-b')
const cupC = document.getElementById('cup-c')
const status = document.getElementById('status')
const items = Array.from(document.querySelectorAll('#steps li'))
const button = document.getElementById('next')
let cursor = 0

function paint() {
  cupA.textContent = values.a
  cupB.textContent = values.b
  cupC.textContent = values.c
}

function restart() {
  values.a = '4'
  values.b = '9'
  values.c = 'пусто'
  cursor = 0
  items.forEach((item) => item.classList.remove('is-current'))
  status.textContent = 'Алгоритм ещё не запущен.'
  button.textContent = 'Следующий шаг'
  paint()
}

button.addEventListener('click', () => {
  if (cursor >= steps.length) {
    restart()
    return
  }
  steps[cursor]()
  items.forEach((item, index) => item.classList.toggle('is-current', index === cursor))
  status.textContent = captions[cursor]
  cursor += 1
  button.textContent = cursor >= steps.length ? 'Сначала' : 'Следующий шаг'
  paint()
})
