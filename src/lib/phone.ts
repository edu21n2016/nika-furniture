/** Ethiopian or foreign numbers, with or without +, spaces or dashes: 9 to 15 digits. Used by the form and by the server. */
export const isPhone = (text: string) => text.length <= 30 && /^\+?[\d\s()-]+$/.test(text) && /^\d{9,15}$/.test(text.replace(/\D/g, ''))
