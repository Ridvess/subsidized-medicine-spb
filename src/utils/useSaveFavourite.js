import {reactive} from 'vue'

function readList(code) {
    try {
        const saved = JSON.parse(localStorage.getItem(code) ?? '[]')
        return Array.isArray(saved) ? saved : []
    } catch {
        return []
    }
}

export const favourites = reactive({
    drug: readList('drug'),
    store: readList('store'),
})

export function saveFavourite(code, data) {
    const list = favourites[code]
    const index = list.indexOf(data)

    if (index === -1) {
        list.push(data)
    } else {
        list.splice(index, 1)
    }

    localStorage.setItem(code, JSON.stringify(list))
}

export function checkFavourite(code, data) {
    return favourites[code].includes(data)
}
