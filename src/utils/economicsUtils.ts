import {StageProposal} from '../types/kynexa';

export interface TrainerEconomicsSummary {
  potentialSalesVolume: number;
  confirmedAdhesionsCount: number;
  declaredPaymentsCount: number;
  recordedAttendanceCount: number;
  declaredRevenue: number;
  completedEventsCount: number;
  platformPilotCost: number;
}

export const computeTrainerEconomics = (
  proposals: StageProposal[],
  pilotFeeEur: number
): TrainerEconomicsSummary => {
  let potentialSalesVolume = 0;
  let confirmedAdhesionsCount = 0;
  let declaredPaymentsCount = 0;
  let recordedAttendanceCount = 0;
  let declaredRevenue = 0;
  let completedEventsCount = 0;

  proposals.forEach((prop) => {
    if (prop.status === 'cancelled' || prop.status === 'archived') return;

    const validAdhered = prop.participations.filter(
      (p) =>
        p.state === 'adhered' &&
        p.lastConfirmedVersion === prop.priceOrVenueVersion
    );

    potentialSalesVolume += validAdhered.length * prop.price;

    if (prop.status === 'confirmed' || prop.status === 'completed') {
      confirmedAdhesionsCount += validAdhered.length;
    }

    prop.participations.forEach((p) => {
      if (p.organizerPaymentDeclared && p.state !== 'cancelled') {
        declaredPaymentsCount += 1;
        declaredRevenue += prop.price;
      }
      if (p.attendance === 'present') {
        recordedAttendanceCount += 1;
      }
    });

    if (prop.status === 'completed') {
      completedEventsCount += 1;
    }
  });

  return {
    potentialSalesVolume,
    confirmedAdhesionsCount,
    declaredPaymentsCount,
    recordedAttendanceCount,
    declaredRevenue,
    completedEventsCount,
    platformPilotCost: completedEventsCount * pilotFeeEur,
  };
};
