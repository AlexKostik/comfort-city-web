'use strict';

// Фиксированные учебные тарифы: рубли за кВт·ч или м³.
const TARIFS = {
    electro: 5.40,
    hvs: 45.00,
    gvs: 190.00
};
const METERS = [
    { id: 'electro', name: 'Электроэнергия', unit: 'кВт·ч', example: [1200, 1300] },
    { id: 'hvs', name: 'Холодная вода', unit: 'м³', example: [24, 29] },
    { id: 'gvs', name: 'Горячая вода', unit: 'м³', example: [15, 18] }
];
const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB' });
const quantity = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 3 });

document.querySelectorAll('[data-tariff]').forEach((label) => {
    label.textContent = money.format(TARIFS[label.dataset.tariff]);
});

const form = document.getElementById('calculator-form');

if (form) {
    const result = document.getElementById('calc-result');
    const details = document.getElementById('result-details');
    const total = document.getElementById('total-sum');
    const error = document.getElementById('form-error');
    const field = (id, edge) => document.getElementById(id + '-' + edge);

    function clearOutput() {
        result.hidden = true;
        error.hidden = true;
        error.textContent = '';
        form.querySelectorAll('[aria-invalid]').forEach((input) => {
            input.removeAttribute('aria-invalid');
            input.removeAttribute('aria-describedby');
        });
    }

    function showError(text, input) {
        error.textContent = text;
        error.hidden = false;
        input.setAttribute('aria-invalid', 'true');
        input.setAttribute('aria-describedby', 'form-error');
        input.focus();
    }

    form.addEventListener('input', clearOutput);
    form.addEventListener('reset', clearOutput);

    document.getElementById('fill-example').addEventListener('click', () => {
        for (const meter of METERS) {
            field(meter.id, 'start').value = meter.example[0];
            field(meter.id, 'end').value = meter.example[1];
        }
        clearOutput();
    });

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        clearOutput();
        const lines = [];
        let totalKopecks = 0;

        for (const meter of METERS) {
            const start = field(meter.id, 'start');
            const end = field(meter.id, 'end');

            for (const [input, side] of [[start, 'начальное'], [end, 'конечное']]) {
                if (!input.validity.valid || !Number.isFinite(input.valueAsNumber)) {
                    showError(meter.name + ': введите ' + side +
                        ' показание от 0 до 99 999 999, не более трёх знаков после запятой.', input);
                    return;
                }
            }

            // Целые тысячные убирают погрешность при вычитании показаний.
            const units = Math.round(end.valueAsNumber * 1000) -
                Math.round(start.valueAsNumber * 1000);
            if (units < 0) {
                showError(meter.name + ': конечное показание не может быть меньше начального.', end);
                return;
            }

            const tariff = TARIFS[meter.id];
            const costKopecks = Math.round(units * Math.round(tariff * 100) / 1000);
            totalKopecks += costKopecks;
            const line = document.createElement('p');
            line.textContent = meter.name + ': ' + quantity.format(units / 1000) +
                ' ' + meter.unit + ' × ' + money.format(tariff) +
                ' = ' + money.format(costKopecks / 100);
            lines.push(line);
        }

        details.replaceChildren(...lines);
        total.textContent = money.format(totalKopecks / 100);
        result.hidden = false;
    });
}
