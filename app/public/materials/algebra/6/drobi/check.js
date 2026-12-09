const form = document.getElementById('practice')
const input = document.getElementById('answer')
const result = document.getElementById('result')

form.addEventListener('submit', (event) => {
  event.preventDefault()
  const value = input.value.trim().replace(/\s+/g, '')
  if (value === '5/12') {
    result.textContent = 'Верно: 5/12.'
  } else {
    result.textContent = 'Пока не сходится. Приведите дроби к знаменателю 12.'
  }
})
