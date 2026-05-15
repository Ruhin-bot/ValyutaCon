const commissions = {
    ABC: { buy: 0.01, sell: -0.005 },
    NEW: { buy: 0.02, sell: -0.01 },
    AME: { buy: 0.015, sell: -0.015 },
    RED: { buy: 0.005, sell: -0.005 }
};

let state = {
    leftCur: 'RUB',
    rightCur: 'USD',
    activeBank: 'NEW',
    lastInput: 'left'
};

const leftInput = document.getElementById('left-input');
const rightInput = document.getElementById('right-input');
const leftRateInfo = document.getElementById('left-rate-info');
const rightRateInfo = document.getElementById('right-rate-info');
const buyValue = document.getElementById('buy-value');
const sellValue = document.getElementById('sell-value');
const errorMsg = document.getElementById('error-message');

function getExchangeRate(base, target) {
    if (base === target) return Promise.resolve(1);

    return fetch(`https://open.er-api.com/v6/latest/${base}`)
        .then(response => {
            if (!response.ok) throw new Error("Şəbəkə xətası");
            return response.json();
        })
        .then(data => {
            errorMsg.innerText = "";
            return data.rates[target];
        })
        .catch(error => {
            const cachedRates = localStorage.getItem(`rate_${base}`);
            if (cachedRates) {
                errorMsg.innerText = "Oflayn rejim: Köhnə məlumatlar istifadə olunur.";
                return JSON.parse(cachedRates)[target];
            } else {
                errorMsg.innerText = "Xəta: Məlumat əldə edilmədi.";
                return null;
            }
        });
}

function formatInput(val) {
    let formatted = val.replace(/,/g, '.').replace(/[^0-9.]/g, '');
    const parts = formatted.split('.');
    if (parts.length > 2) formatted = parts[0] + '.' + parts.slice(1).join('');
    if (Number(formatted) > 10000) formatted = '10000';
    return formatted;
}

function updateConverter() {
    return getExchangeRate(state.leftCur, state.rightCur)
        .then(rate => {
            if (rate === null) return;

            if (state.lastInput === 'left') {
                const amount = Number(leftInput.value) || 0;
                const converted = amount * rate;
                rightInput.value = leftInput.value === "" ? "" : converted.toFixed(4);
            } else {
                const rateReverse = 1 / rate;
                const amount = Number(rightInput.value) || 0;
                const converted = amount * rateReverse;
                leftInput.value = rightInput.value === "" ? "" : converted.toFixed(4);
            }

            leftRateInfo.innerText = `1 ${state.leftCur} = ${rate.toFixed(4)} ${state.rightCur}`;
            rightRateInfo.innerText = `1 ${state.rightCur} = ${(1 / rate).toFixed(4)} ${state.leftCur}`;

            updateBankRates();
        });
}

function updateBankRates() {
    const targetAmount = Number(rightInput.value) || 0;
    const bank = commissions[state.activeBank];

    const buyResult = targetAmount * (1 + bank.buy);
    const sellResult = targetAmount * (1 + bank.sell);

    buyValue.innerText = buyResult.toFixed(2);
    sellValue.innerText = sellResult.toFixed(2);
}

document.querySelectorAll('.currency-selector button[data-cur]').forEach(btn => {
    btn.addEventListener('click', (e) => {
        const parentId = e.target.parentElement.id;
        document.querySelectorAll(`#${parentId} button`).forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');

        if (parentId === 'left-currencies') state.leftCur = e.target.dataset.cur;
        else state.rightCur = e.target.dataset.cur;

        updateConverter();
    });
});

document.querySelectorAll('#bank-selector button').forEach(btn => {
    btn.addEventListener('click', (e) => {
        document.querySelectorAll('#bank-selector button').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        state.activeBank = e.target.dataset.bank;
        updateBankRates();
    });
});

leftInput.addEventListener('input', (e) => {
    e.target.value = formatInput(e.target.value);
    state.lastInput = 'left';
    updateConverter();
});

rightInput.addEventListener('input', (e) => {
    e.target.value = formatInput(e.target.value);
    state.lastInput = 'right';
    updateConverter();
});

window.addEventListener('load', updateConverter);
window.addEventListener('online', updateConverter);