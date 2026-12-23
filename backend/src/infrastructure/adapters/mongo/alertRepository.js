import SavedAlert from '../../../models/SavedAlert.js';

export const mongoAlertRepository = {
  countActiveForUser: (userId) => SavedAlert.countDocuments({ user: userId, isActive: true }),
  create: async (data) => {
    const alert = await SavedAlert.create(data);
    await alert.populate('location', 'name');
    return alert;
  },
  listForUser: (userId) => SavedAlert.find({ user: userId }).sort({ createdAt: -1 }).populate('location', 'name'),
  deleteForUser: (id, userId) => SavedAlert.findOneAndDelete({ _id: id, user: userId }),
  findMatchingAlerts: (category, locationId) => SavedAlert.find({
    isActive: true,
    category: { $in: [null, category] },
    location: { $in: [null, locationId] },
  }).populate('user', 'universityEmail accountStatus'),
};
