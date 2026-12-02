const categoryLabels = {
  "Alimenta??o": "Alimentação",
  "AlimentaÃ§Ã£o": "Alimentação",
  "Sal?rio": "Salário",
  "SalÃ¡rio": "Salário",
};

export const categoryLabel = (category) => categoryLabels[category] || category;
