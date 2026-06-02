const startButton = document.getElementById('start-valuation');
const progressPanel = document.getElementById('progress-panel');
const stepNumber = document.getElementById('step-number');
const stepTitle = document.getElementById('step-title');
const stepDescription = document.getElementById('step-description');
const progressPercent = document.getElementById('progress-percent');
const progressFill = document.getElementById('progress-fill');
const processingMessages = document.getElementById('processing-messages');
const leadForm = document.getElementById('lead-form');
const resultScreen = document.getElementById('result-screen');
const authoritySection = document.getElementById('authority-section');
const finalCta = document.getElementById('final-cta');
const resultMinimum = document.getElementById('result-minimum');
const resultAverage = document.getElementById('result-average');
const resultMaximum = document.getElementById('result-maximum');
const resultSummary = document.getElementById('result-summary');
const downloadPdfButton = document.getElementById('download-pdf');

const stepScreens = [
	document.getElementById('step-1'),
	document.getElementById('step-2'),
	document.getElementById('step-3'),
	document.getElementById('step-4'),
	document.getElementById('step-5'),
	document.getElementById('step-6'),
	document.getElementById('step-7'),
	document.getElementById('step-8'),
];
const heroScreen = document.getElementById('hero-screen');
const leadScreen = document.getElementById('lead-screen');

const assessmentState = {
	area: 0,
	quartos: 2,
	suite: false,
	vagas: 0,
	acabamento: 'Original',
	status: 'Quitado',
	venda: 'Imediatamente',
	nome: '',
	whatsapp: '',
	email: '',
};

const adminConfig = {
	valorMetro: 4700,
};

const processingSteps = [
	'✓ Comparando imóveis semelhantes',
	'✓ Calculando valor por metro quadrado',
	'✓ Analisando diferenciais',
	'✓ Gerando análise comparativa',
	'✓ Preparando relatório profissional',
];

function showScreen(screenElement) {
	document.querySelectorAll('.screen').forEach(screen => {
		screen.classList.remove('active');
	});
	screenElement.classList.add('active');
}

function updateProgress(stepIndex) {
	const total = stepScreens.length;
	const percent = Math.round(((stepIndex + 1) / total) * 100);
	progressPercent.textContent = `${percent}% concluído`;
	progressFill.style.width = `${percent}%`;
	stepNumber.textContent = `Etapa ${stepIndex + 1} de ${total}`;
}

function openStep(index) {
	try {
		if (index < 1 || index > stepScreens.length) return;
		heroScreen.classList.remove('active');
		progressPanel.classList.remove('hidden');
		stepScreens.forEach((screen, idx) => {
			if (!screen) return; // defensivo: ignore elementos ausentes
			const isActive = idx === index - 1;
			screen.classList.toggle('active', isActive);
			screen.classList.toggle('hidden', !isActive);
		});
		updateStepHeader(index);
		updateProgress(index - 1);
		if (index === stepScreens.length) {
			processingMessages.innerHTML = '';
			startProcessingSequence();
		}
	} catch (err) {
		console.error('Erro em openStep:', err);
		alert('Ocorreu um erro ao mudar de etapa. Abra o console para mais detalhes.');
	}
}

function updateStepHeader(index) {
	const titles = [
		'Qual a metragem do seu apartamento?',
		'Quantos quartos possui?',
		'Possui suíte?',
		'Quantas vagas de garagem?',
		'Qual o padrão de acabamento?',
		'Seu apartamento está:',
		'Pretende vender?',
		'Sua avaliação está sendo processada',
	];
	const descriptions = [
		'Esse é o principal fator utilizado para calcular o valor do seu imóvel.',
		'A quantidade de quartos é essencial para estimar o preço de venda.',
		'Suítes elevam o valor do metro quadrado.',
		'Garagens têm impacto direto no apelo de venda.',
		'O acabamento faz diferença na faixa de negociação.',
		'A condição documental influencia a confiança do comprador.',
		'Entendemos sua urgência para vender ou pesquisar.',
		'Aguarde enquanto consolidamos sua avaliação premium.',
	];
	stepTitle.textContent = titles[index - 1];
	stepDescription.textContent = descriptions[index - 1];
}

function showLeadCapture() {
	stepScreens.forEach(screen => {
		screen.classList.remove('active');
		screen.classList.add('hidden');
	});
	leadScreen.classList.remove('hidden');
	leadScreen.classList.add('active');
	progressPanel.classList.add('hidden');
}

function showResult() {
	const values = calculateAssessment();
	resultMinimum.textContent = formatCurrency(values.minimum);
	resultAverage.textContent = formatCurrency(values.recommended);
	resultMaximum.textContent = formatCurrency(values.maximum);
	resultSummary.innerHTML = `Esta estimativa parte de um valor médio de <strong>${formatCurrency(values.basePerM2)}/m²</strong> para seu perfil de <strong>${assessmentState.quartos} quartos</strong>, ajustado por <strong>${assessmentState.suite ? 'suíte' : 'sem suíte'}</strong>, <strong>${assessmentState.vagas} vaga(s)</strong>, acabamento <strong>${assessmentState.acabamento}</strong>, situação <strong>${assessmentState.status}</strong> e prazo de venda <strong>${assessmentState.venda}</strong>. O resultado reflete a realidade de mercado mais próxima do Borges Landeiro.`;
	leadScreen.classList.remove('active');
	leadScreen.classList.add('hidden');
	resultScreen.classList.remove('hidden');
	resultScreen.classList.add('active');
	authoritySection.classList.remove('hidden');
	finalCta.classList.remove('hidden');
}

// --- Text-fit helpers to ensure numbers always fit inside their boxes ---
function fitTextToContainer(el, minFontSize = 10) {
	if (!el) return;
	const parent = el.parentElement;
	if (!parent) return;
	const available = parent.clientWidth - 24; // padding allowance
	// start from computed font-size or a sensible default
	let style = window.getComputedStyle(el);
	let fontSize = parseFloat(style.fontSize) || 32;
	el.style.whiteSpace = 'nowrap';
	// reduce until it fits or reach minFontSize
	while (el.scrollWidth > available && fontSize > minFontSize) {
		fontSize -= 1;
		el.style.fontSize = fontSize + 'px';
	}
}

function adjustResultNumbers() {
	['result-minimum', 'result-average', 'result-maximum'].forEach(id => {
		const el = document.getElementById(id);
		if (!el) return;
		// reset to CSS base then fit
		el.style.fontSize = '';
		fitTextToContainer(el, 10);
	});
}

// debounce helper
function debounce(fn, wait = 120) {
	let t;
	return (...args) => {
		clearTimeout(t);
		t = setTimeout(() => fn(...args), wait);
	};
}

window.addEventListener('resize', debounce(() => adjustResultNumbers(), 120));

// Ensure numbers fit when results are shown
const originalShowResult = showResult;
showResult = function() {
	originalShowResult();
	// after DOM is visible, adjust sizes
	requestAnimationFrame(() => adjustResultNumbers());
};

function formatCurrency(amount) {
	return new Intl.NumberFormat('pt-BR', {
		style: 'currency',
		currency: 'BRL',
		maximumFractionDigits: 0,
	}).format(amount);
}

function getMarketPricePerM2() {
	const baseByRooms = assessmentState.quartos === 1 ? 5200 : assessmentState.quartos === 2 ? 5600 : assessmentState.quartos === 3 ? 6000 : 6400;
	return baseByRooms;
}

function calculateAssessment() {
	const basePerM2 = getMarketPricePerM2();
	const baseValue = assessmentState.area * basePerM2;

	const suiteFactor = assessmentState.suite ? 0.04 : 0;
	const quartosFactor = assessmentState.quartos === 1 ? -0.04 : assessmentState.quartos === 2 ? 0 : assessmentState.quartos === 3 ? 0.05 : 0.09;
	const vagasFactor = assessmentState.vagas === 0 ? -0.03 : assessmentState.vagas === 1 ? 0 : assessmentState.vagas === 2 ? 0.04 : 0.08;
	const acabamentoFactor = assessmentState.acabamento === 'Original' ? 0 : assessmentState.acabamento === 'Semi Reformado' ? 0.03 : assessmentState.acabamento === 'Reformado' ? 0.065 : 0.12;
	const statusFactor = assessmentState.status === 'Quitado' ? 0.05 : assessmentState.status === 'Financiado' ? 0.015 : 0;

	const adjustment = 1 + suiteFactor + quartosFactor + vagasFactor + acabamentoFactor + statusFactor;
	const recommended = Math.round(baseValue * adjustment);

	const minimumMargin = assessmentState.venda === 'Imediatamente' ? 0.92 : assessmentState.venda === 'Até 3 meses' ? 0.94 : assessmentState.venda === 'Até 6 meses' ? 0.96 : 0.97;
	const maximumMargin = assessmentState.venda === 'Imediatamente' ? 1.00 : assessmentState.venda === 'Até 3 meses' ? 1.05 : assessmentState.venda === 'Até 3 meses' ? 1.08 : 1.1;
	const minimum = Math.round(recommended * minimumMargin);
	const maximum = Math.round(recommended * maximumMargin);

	return { minimum, recommended, maximum, basePerM2, adjustment };
}

function startProcessingSequence() {
	const messages = processingSteps.map(text => {
		const message = document.createElement('p');
		message.textContent = text;
		processingMessages.appendChild(message);
		return message;
	});

	let current = 0;
	const interval = setInterval(() => {
		if (current > 0) messages[current - 1].classList.remove('active');
		if (current < messages.length) {
			messages[current].classList.add('active');
			current += 1;
		} else {
			clearInterval(interval);
			setTimeout(showLeadCapture, 800);
		}
	}, 900);
}

function setState(key, value) {
	if (key === 'suite') {
		assessmentState.suite = value === 'true';
	} else if (key === 'quartos' || key === 'vagas') {
		assessmentState[key] = value === '3+' ? 3 : Number(value);
	} else {
		assessmentState[key] = value;
	}
}

startButton.addEventListener('click', () => {
	heroScreen.classList.remove('active');
	progressPanel.classList.remove('hidden');
	openStep(1);
});

// Fallback: if the start button wasn't found (rare), use delegated listener
if (!startButton) {
	document.addEventListener('click', (e) => {
		const target = e.target;
		if (target && target.id === 'start-valuation') {
			heroScreen.classList.remove('active');
			progressPanel.classList.remove('hidden');
			openStep(1);
		}
	});
}

const step1Next = document.getElementById('step-1-next');
step1Next.addEventListener('click', () => {
	const inputArea = document.getElementById('input-area');
	const areaValue = Number(inputArea.value);
	if (!areaValue || areaValue < 10) {
		inputArea.focus();
		return;
	}
	assessmentState.area = areaValue;
	openStep(2);
});

document.querySelectorAll('.option-btn, .option-card').forEach(button => {
	button.addEventListener('click', () => {
		const key = button.dataset.key;
		const value = button.dataset.value;
		setState(key, value);
		const currentScreen = button.closest('.screen');
		const currentIndex = stepScreens.indexOf(currentScreen);
		if (currentIndex < stepScreens.length - 1) {
			openStep(currentIndex + 2);
		}
		if (currentIndex === stepScreens.length - 1) {
			startProcessingSequence();
		}
	});
});

stepScreens[stepScreens.length - 1].addEventListener('transitionend', () => {
	// placeholder for future animations
});

leadForm.addEventListener('submit', event => {
	event.preventDefault();
	const nameInput = document.getElementById('owner-name');
	const whatsappInput = document.getElementById('owner-whatsapp');
	const emailInput = document.getElementById('owner-email');

	if (!nameInput.value.trim() || !whatsappInput.value.trim() || !emailInput.value.trim()) {
		alert('Por favor, preencha todos os campos para receber sua avaliação.');
		return;
	}

	assessmentState.nome = nameInput.value.trim();
	assessmentState.whatsapp = whatsappInput.value.trim();
	assessmentState.email = emailInput.value.trim();

	showResult();
});

function generatePDF() {
	const { jsPDF } = window.jspdf;
	const doc = new jsPDF({ format: 'a4', unit: 'pt' });
	const now = new Date();
	const date = now.toLocaleDateString('pt-BR');
	const values = calculateAssessment();

	doc.setFillColor(12, 18, 40);
	doc.rect(0, 0, 595, 842, 'F');
	doc.setFont('helvetica', 'bold');
	doc.setFontSize(18);
	doc.setTextColor(212, 175, 55);
	doc.text('Alisson Lacerda', 40, 60);
	doc.setFontSize(10);
	doc.setTextColor(255, 255, 255);
	doc.text('CRECI 26.488', 40, 78);
	doc.text('WhatsApp: (61) 98101-5266', 40, 96);

	doc.setFontSize(14);
	doc.setTextColor(212, 175, 55);
	doc.text('Relatório de Avaliação', 40, 130);
	doc.setFontSize(10);
	doc.text(`Data: ${date}`, 40, 150);
	doc.text(`Proprietário: ${assessmentState.nome}`, 40, 170);
	doc.text(`WhatsApp: ${assessmentState.whatsapp}`, 40, 186);
	doc.text(`E-mail: ${assessmentState.email}`, 40, 202);

	doc.setFillColor(212, 175, 55, 0.15);
	doc.rect(40, 220, 515, 1, 'F');

	doc.setFontSize(12);
	doc.setTextColor(255, 255, 255);
	doc.text('Características do Imóvel', 40, 240);
	doc.setFontSize(10);
	doc.text(`Área construída: ${assessmentState.area}m²`, 40, 260);
	doc.text(`Quartos: ${assessmentState.quartos}`, 40, 276);
	doc.text(`Suíte: ${assessmentState.suite ? 'Sim' : 'Não'}`, 40, 292);
	doc.text(`Vagas: ${assessmentState.vagas}`, 40, 308);
	doc.text(`Acabamento: ${assessmentState.acabamento}`, 40, 324);
	doc.text(`Situação: ${assessmentState.status}`, 40, 340);
	doc.text(`Intenção de venda: ${assessmentState.venda}`, 40, 356);

	doc.setFontSize(12);
	doc.setTextColor(212, 175, 55);
	doc.text('Estimativa de Valores', 40, 390);
	doc.setFontSize(10);
	doc.text(`Valor mínimo: ${formatCurrency(values.minimum)}`, 40, 412);
	doc.text(`Valor recomendado: ${formatCurrency(values.recommended)}`, 40, 428);
	doc.text(`Valor máximo: ${formatCurrency(values.maximum)}`, 40, 444);
	doc.text(`Prazo de venda: ${assessmentState.venda}`, 40, 460);

	const chartX = 40;
	const chartY = 470;
	const chartWidth = 515;
	const chartHeight = 110;
	const minWidth = 0.8 * chartWidth;
	const recWidth = 0.92 * chartWidth;
	const maxWidth = chartWidth;

	doc.setDrawColor(212, 175, 55);
	doc.rect(chartX, chartY, chartWidth, chartHeight, 'S');
	doc.setFillColor(212, 175, 55, 0.2);
	doc.rect(chartX + 10, chartY + 12, minWidth, 24, 'F');
	doc.rect(chartX + 10, chartY + 46, recWidth, 24, 'F');
	doc.rect(chartX + 10, chartY + 80, maxWidth, 24, 'F');
	doc.setFontSize(9);
	doc.setTextColor(255, 255, 255);
	doc.text('Valor mínimo', chartX + 14, chartY + 28);
	doc.text('Valor recomendado', chartX + 14, chartY + 62);
	doc.text('Valor máximo', chartX + 14, chartY + 96);

	doc.setFontSize(12);
	doc.setTextColor(255, 255, 255);
	doc.text('Considerações do corretor', 40, 600);
	doc.setFontSize(10);
	doc.text('A avaliação utiliza a metragem como base principal e aplica ajustes conforme suíte, vagas, acabamento e quitação do imóvel.', 40, 620, { maxWidth: 515 });

	doc.setFontSize(12);
	doc.setTextColor(212, 175, 55);
	doc.text('Como a avaliação é feita', 40, 660);
	doc.setFontSize(10);
	doc.setTextColor(255, 255, 255);
	doc.text('1. A área em m² é o fator base do cálculo de valor por metro quadrado.', 40, 680, { maxWidth: 515 });
	doc.text('2. Suítes e número de quartos influenciam diretamente no apelo de mercado.', 40, 698, { maxWidth: 515 });
	doc.text('3. Vagas e padrão de acabamento aumentam a faixa de negociação final.', 40, 716, { maxWidth: 515 });
	doc.text('4. Imóveis quitados recebem um acréscimo de confiança e liquidez na avaliação.', 40, 734, { maxWidth: 515 });
	doc.text('5. O resultado reflete uma estimativa de mercado para o seu apartamento no Borges Landeiro.', 40, 752, { maxWidth: 515 });

	doc.save('avaliacao-borges-landeiro.pdf');
}

downloadPdfButton.addEventListener('click', generatePDF);

