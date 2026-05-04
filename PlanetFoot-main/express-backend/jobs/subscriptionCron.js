import cron from 'node-cron';
import Subscription from '../models/Subscription.js';
import SubscriptionAlert from '../models/SubscriptionAlert.js';

export const startSubscriptionCron = () => {
  // Tourne chaque jour à 00:01
  cron.schedule('1 0 * * *', async () => {
    console.log('[CRON] Démarrage vérification des abonnements...');
    try {
      const activeSubs = await Subscription.find({ status: 'ACTIVE' });
      
      const todayStr = new Date().toISOString().split('T')[0];
      const todayDate = new Date(todayStr);
      
      for (const sub of activeSubs) {
        let shouldExpire = false;

        // 1. Check endDate dépassée
        if (sub.endDate < todayStr) {
          shouldExpire = true;
          sub.status = 'EXPIRED';
          await SubscriptionAlert.create({
            subscriptionId: sub._id,
            alertType: 'EXPIRED'
          });
        }
        
        // 2. Check sessionLimit atteint (Au cas où non catché par mark-session)
        if (!shouldExpire && sub.sessionLimit !== null && sub.sessionsUsed >= sub.sessionLimit) {
          shouldExpire = true;
          sub.status = 'EXPIRED';
          await SubscriptionAlert.create({
            subscriptionId: sub._id,
            alertType: 'LIMIT_REACHED'
          });
        }

        // 3. Check NEAR_END (7j avant) - si pas encore expiré
        if (!shouldExpire) {
          const endDateObj = new Date(sub.endDate);
          const diffTime = endDateObj.getTime() - todayDate.getTime();
          const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          
          if (diffDays === 7) {
            // Vérifier s'il n'y a pas déjà une alerte NEAR_END non lue pour éviter les doublons
            const existingAlert = await SubscriptionAlert.findOne({
              subscriptionId: sub._id,
              alertType: 'NEAR_END',
              isRead: false
            });
            
            if (!existingAlert) {
              await SubscriptionAlert.create({
                subscriptionId: sub._id,
                alertType: 'NEAR_END'
              });
            }
          }
        }

        if (shouldExpire) {
          await sub.save();
        }
      }
      
      console.log('[CRON] Vérification des abonnements terminée.');
    } catch (error) {
      console.error('[CRON] Erreur lors de la vérification des abonnements:', error);
    }
  });
};
