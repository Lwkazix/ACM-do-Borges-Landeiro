const express = require('express');
const fetch = require('node-fetch');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname)));

const PORTAL_CONFIGS = [
  {
    name: 'DF Imóveis',
    endpoint: process.env.DF_IMOVEIS_API_URL || '',
    apiKey: process.env.DF_IMOVEIS_API_KEY || '',
  },
  {
    name: 'Wimoveis',
    endpoint: process.env.WIMOVEIS_API_URL || '',
    apiKey: process.env.WIMOVEIS_API_KEY || '',
  },
  {
    name: 'Zap Imóveis',
    endpoint: process.env.ZAP_IMOVEIS_API_URL || '',
    apiKey: process.env.ZAP_IMOVEIS_API_KEY || '',
  },
  {
    name: 'Viva Real',
    endpoint: process.env.VIVA_REAL_API_URL || '',
    apiKey: process.env.VIVA_REAL_API_KEY || '',
  },
  {
    name: 'OLX Imóveis',
    endpoint: process.env.OLX_IMOVEIS_API_URL || '',
    apiKey: process.env.OLX_IMOVEIS_API_KEY || '',
  },
];

const SAMPLE_IMAGE = 'https://images.unsplash.com/photo-1560184897-6b7d29aac245?auto=format&fit=crop&w=300&q=60';

function buildQueryParams(formData) {
  const params = {
    cep: formData.cep || '',
    endereco: formData.endereco || '',
    bairro: formData.bairro || '',
    cidade: formData.cidade || '',
    uf: formData.uf || '',
    tipo: formData.tipo || '',
    planta: formData.planta || '',
    area: formData.areaConstruida || '',
    quartos: formData.quartos || '',
  };
  return Object.entries(params).reduce((acc, [key, value]) => {
    if (value) acc.set(key, value);
    return acc;
  }, new URLSearchParams());
}

function getPlantFactor(planta) {
  const key = String(planta || '').toLowerCase();
  const factors = {
    'padrão': 1.0,
    'flexível': 1.03,
    'integração gourmet': 1.06,
    'cobertura': 1.12,
    'garden': 1.08,
    'duplex': 1.1,
    'triplex': 1.1,
    'studio': 0.98,
    'loft': 1.02,
  };
  return factors[key] || 1.0;
}

function normalizePortalListings(portalName, raw) {
  if (!raw) return [];
  let items = raw;
  if (!Array.isArray(items)) {
    if (Array.isArray(raw.results)) items = raw.results;
    else if (Array.isArray(raw.listings)) items = raw.listings;
    else if (Array.isArray(raw.items)) items = raw.items;
    else items = [];
  }

  return items
    .map(item => {
      const address = item.address || item.endereco || item.location || item.title || 'Endereço não informado';
      const area = Number(item.area || item.builtArea || item.size || 0);
      const rooms = Number(item.rooms || item.bedrooms || item.quartos || 0);
      const price = Number(item.price || item.valor || item.preco || item.priceSale || 0);
      const link = item.url || item.link || item.detailUrl || '#';
      const photo = item.photo || item.image || item.thumbnail || SAMPLE_IMAGE;
      const features = item.features || item.caracteristicas || item.diferenciais || [];

      return {
        portal: portalName,
        address,
        area: area > 0 ? area : undefined,
        rooms: rooms > 0 ? rooms : undefined,
        price: price > 0 ? price : undefined,
        link,
        photo,
        features,
      };
    })
    .filter(item => item.price && item.area);
}

async function fetchPortalListings(portal, formData) {
  if (!portal.endpoint) {
    return [];
  }

  try {
    const searchParams = buildQueryParams(formData);
    const url = `${portal.endpoint}?${searchParams.toString()}`;
    const headers = {
      Accept: 'application/json',
    };
    if (portal.apiKey) {
      headers.Authorization = `Bearer ${portal.apiKey}`;
    }

    const response = await fetch(url, { headers, timeout: 10000 });
    if (!response.ok) {
      return [];
    }

    const json = await response.json();
    return normalizePortalListings(portal.name, json);
  } catch (error) {
    console.error(`Erro ao buscar ${portal.name}:`, error.message);
    return [];
  }
}

function calculateSimilarity(formData, listing) {
  const cityMatch = formData.cidade && listing.address.toLowerCase().includes(formData.cidade.toLowerCase()) ? 1 : 0;
  const ufMatch = formData.uf && listing.address.toLowerCase().includes(formData.uf.toLowerCase()) ? 1 : 0;
  const locationScore = Math.min(1, cityMatch + ufMatch * 0.5);

  const builtAreaDiff = Math.abs(formData.areaConstruida - listing.area) / Math.max(formData.areaConstruida, listing.area, 1);
  const areaBuiltScore = 1 - Math.min(1, builtAreaDiff);
  const areaLotScore = areaBuiltScore;

  const roomDiff = Math.abs(formData.quartos - listing.rooms) / Math.max(formData.quartos, listing.rooms, 1);
  const roomScore = 1 - Math.min(1, roomDiff);

  const planFactor = getPlantFactor(formData.planta);
  const planScore = Math.min(1, Math.max(0.65, 0.8 + (planFactor - 1) * 0.4));

  const differentials = [
    'piscina',
    'área gourmet',
    'gourmet',
    'energia solar',
    'armários planejados',
    'condomínio fechado',
    'academia',
    'sauna',
    'elevador',
    'portaria 24h',
    'escriturado',
    'financiamento',
  ];

  const textFeatures = String(listing.features).toLowerCase();
  const differentialMatches = differentials.reduce(
    (count, feature) => count + (textFeatures.includes(feature) ? 1 : 0),
    0,
  );
  const differentialScore = differentialMatches / differentials.length;

  const documentScore = textFeatures.includes('escriturado') || formData.escriturado ? 1 : 0.8;

  return (
    locationScore * 0.4 +
    areaBuiltScore * 0.2 +
    areaLotScore * 0.1 +
    roomScore * 0.1 +
    planScore * 0.1 +
    differentialScore * 0.05 +
    documentScore * 0.05
  );
}

function estimateValues(listings, formData) {
  if (!listings.length) {
    const planFactor = getPlantFactor(formData.planta);
    const fallbackAverage = Math.round((formData.areaConstruida || 80) * 4200 * planFactor);
    return {
      minimum: Math.round(fallbackAverage * 0.92),
      average: fallbackAverage,
      maximum: Math.round(fallbackAverage * 1.06),
      comparables: [],
      summary: 'Nenhum portal configurado ou nenhum imóvel retornado. Configure as APIs para obter resultados reais.',
    };
  }

  const planFactor = getPlantFactor(formData.planta);
  const scored = listings.map(listing => ({
    ...listing,
    score: calculateSimilarity(formData, listing),
  }));

  scored.sort((a, b) => b.score - a.score);
  const filtered = scored.slice(0, 10);
  const average = Math.round(filtered.reduce((sum, item) => sum + item.price, 0) / filtered.length * planFactor);
  const minimum = Math.round(Math.min(...filtered.map(item => item.price)) * 0.95 * planFactor);
  const maximum = Math.round(Math.max(...filtered.map(item => item.price)) * 1.08 * planFactor);

  return {
    minimum,
    average,
    maximum,
    comparables: filtered.slice(0, 5),
    summary: `Com base na análise dos imóveis anunciados na região, o imóvel avaliado possui valor estimado de ${new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL',
      maximumFractionDigits: 0,
    }).format(average)}. O valor está dentro da faixa de mercado observada para imóveis semelhantes, considerando localização, metragem, padrão construtivo e diferenciais.`,
  };
}

app.post('/api/valuation', async (req, res) => {
  const formData = req.body || {};
  const configuredPortals = PORTAL_CONFIGS.filter(portal => portal.endpoint);

  if (!configuredPortals.length) {
    return res.json({
      ...estimateValues([], formData),
      warning: 'Nenhum endpoint de portal configurado. Defina variáveis de ambiente para usar APIs reais.',
    });
  }

  const fetchPromises = configuredPortals.map(portal => fetchPortalListings(portal, formData));
  const results = await Promise.all(fetchPromises);
  const listings = results.flat();

  const response = estimateValues(listings, formData);
  res.json(response);
});

app.listen(PORT, () => {
  console.log(`Servidor iniciado em http://localhost:${PORT}`);
  console.log('Use POST /api/valuation para enviar os dados de avaliação.');
});
