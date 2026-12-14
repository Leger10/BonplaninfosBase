// Libellés français des types d'événement (events.event_type).
// Les valeurs brutes (voting, ticketing, raffle, stand_rental…) ne doivent
// jamais être affichées telles quelles aux utilisateurs.
export const EVENT_TYPE_LABELS = {
  standard: 'Standard',
  simple: 'Standard',
  ticketing: 'Billetterie',
  voting: 'Votes',
  raffle: 'Tombola',
  stand_rental: 'Stands',
  protected: 'Protégé',
};

export const getEventTypeLabel = (type) =>
  EVENT_TYPE_LABELS[type] || (type ? String(type).replace(/_/g, ' ') : '');
