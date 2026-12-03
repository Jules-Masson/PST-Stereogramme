document.addEventListener('DOMContentLoaded', function() {

    const layer1 = document.getElementById('layer1'); 
    const layer2 = document.getElementById('layer2');   
    const label = document.getElementById('solver-label');
    const stepsBox = document.getElementById('solver-steps');

    const steps = [0, 25, 50, 75, 100];

    steps.forEach((percent, i) => {
        const b = document.createElement('button');
        b.textContent = percent + ' %';
        b.addEventListener('click', () => goToStep(i));
        stepsBox.appendChild(b);
    });

    function goToStep(i) {
        const percent = steps[i];
        layer1.style.opacity = percent / 100;
        label.textContent = percent + ' %';
        [...stepsBox.children].forEach((b, j) => b.classList.toggle('active', j === i));
    }

    goToStep(0);

});