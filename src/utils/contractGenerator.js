import { jsPDF } from 'jspdf';

export const generateContractPDF = (tier, userProfile, pack = null) => {
  const doc = new jsPDF();
  const date = new Date().toLocaleDateString('fr-FR');
  
  // Valeurs par défaut = celles affichées sur /partner-signup (20 / 30 / 40 %,
  // 1 / 2 / 3 ans, zone attribuée par BonPlanInfos). Les valeurs réelles du
  // pack (partner_license_packs), quand elles sont fournies, priment : le
  // contrat dit alors exactement ce que le partenaire a acheté.
  const defaults = {
    starter: { name: "STARTER", share: 20, price: 1000000, years: 1 },
    business: { name: "BUSINESS", share: 30, price: 3000000, years: 2 },
    premium: { name: "PREMIUM", share: 40, price: 5000000, years: 3 },
  }[tier] || { name: "LICENCE", share: 0, price: 0, years: 0 };
  const share = Number(pack?.revenue_share_percent) || defaults.share;
  const price = Number(pack?.fcfa_price) || defaults.price;
  const days = Number(pack?.duration_days) || 0;
  const years = Number(pack?.duration_years) || (days ? Math.floor(days / 365) : defaults.years);
  const coverage = String(pack?.coverage_type || '').toLowerCase();
  const zone = coverage === 'pays'
    ? "Pays (DG Pays)"
    : coverage === 'region' || coverage === 'région'
      ? "Région / Ville (DG Zone)"
      : "Ville ou zone attribuée par BonPlanInfos (DG Zone)";
  const config = {
    title: `CONTRAT DE LICENCE PARTENAIRE - ${(pack?.name || defaults.name).toUpperCase()}`,
    zone,
    commission: share ? `${share} %` : "(part définie par le pack)",
    entry_fee: `${price.toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ')} FCFA`,
    duration: years ? `${years} an${years > 1 ? 's' : ''} (${years * 365} jours)` : "Durée définie par le pack",
  };

  // Helper to add centered text
  const addCenteredText = (text, y, size = 12, style = 'normal') => {
    doc.setFontSize(size);
    doc.setFont('helvetica', style);
    const pageWidth = doc.internal.pageSize.getWidth();
    const textWidth = doc.getStringUnitWidth(text) * size / doc.internal.scaleFactor;
    doc.text(text, (pageWidth - textWidth) / 2, y);
  };

  // Header
  addCenteredText(config.title, 20, 16, 'bold');
  addCenteredText(`Fait le : ${date}`, 30, 10, 'normal');

  // Parties
  let y = 50;
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text("ENTRE LES SOUSSIGNÉS :", 20, y);
  y += 10;
  
  doc.setFont('helvetica', 'normal');
  doc.text("1. La plateforme BonPlanInfos.net, représentée par son administration.", 20, y);
  y += 10;
  doc.text(`2. Le Partenaire : ${userProfile?.full_name || '____________________'}`, 20, y);
  y += 7;
  doc.text(`   Email : ${userProfile?.email || '____________________'}`, 20, y);
  y += 7;
  doc.text(`   Téléphone : ${userProfile?.phone || '____________________'}`, 20, y);

  // Terms
  y += 20;
  doc.setFont('helvetica', 'bold');
  doc.text("IL A ÉTÉ CONVENU CE QUI SUIT :", 20, y);
  y += 10;

  doc.setFont('helvetica', 'normal');
  const terms = [
    `Article 1 : Objet`,
    `Le présent contrat a pour objet de définir les conditions de partenariat pour la zone : ${config.zone}.`,
    ``,
    `Article 2 : Rémunération`,
    `Le Partenaire percevra une commission de ${config.commission} calculée sur les frais de plateforme`,
    `générés par les activités (votes, tombolas, billetterie, stands) dans sa zone de couverture.`,
    ``,
    `Article 3 : Droit d'entrée`,
    `Le Partenaire s'engage à verser un droit d'entrée de ${config.entry_fee} pour valider ce contrat.`,
    ``,
    `Article 4 : Durée`,
    `Ce contrat est conclu pour une durée de ${config.duration}, renouvelable selon les conditions générales.`,
    ``,
    `Article 5 : Engagements`,
    `Le Partenaire s'engage à promouvoir la plateforme dans sa zone et à respecter la charte éthique.`,
    `BonPlanInfos.net s'engage à verser les commissions mensuellement sur demande.`
  ];

  terms.forEach(line => {
    // Basic word wrap logic could be added here if needed, but these lines are short
    doc.text(line, 20, y);
    y += 7;
  });

  // Signatures
  y += 20;
  // Check page overflow
  if (y > 250) {
      doc.addPage();
      y = 20;
  }

  doc.text("Pour BonPlanInfos.net", 20, y);
  doc.text("Le Partenaire (Mention 'Lu et approuvé')", 120, y);
  
  doc.rect(20, y + 5, 70, 30); // Box for Admin signature
  doc.rect(120, y + 5, 70, 30); // Box for Partner signature

  // Footer
  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setFontSize(8);
  doc.setTextColor(100);
  addCenteredText("Site web : https://bonplaninfos.net | Contact : admin@bonplaninfos.net", pageHeight - 10, 8);

  doc.save(`Contrat_BonPlanInfos_${tier.toUpperCase()}.pdf`);
};