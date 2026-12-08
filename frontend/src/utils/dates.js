export function formatDate(date) {
    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

export function getTodayDate() {
    return formatDate(new Date());
}

export function isDateWithinRange(
    date,
    startDate,
    endDate
) {
    return date >= startDate && date <= endDate;
}