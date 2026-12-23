import CampusLocation from '../../../models/CampusLocation.js';
import ItemReport from '../../../models/ItemReport.js';
import ItemPrivateDetail from '../../../models/ItemPrivateDetail.js';
import { skipFor, metaFor } from '../../../utils/pagination.js';

const byName = { name: 1 };
const collation = { locale: 'en', strength: 2 };
export const mongoCatalogRepository = {
  listActiveLocations: () => CampusLocation.find({ isActive: true }).sort(byName).collation(collation),
  listAllLocations: () => CampusLocation.find().sort(byName).collation(collation),
  createLocation: (data) => CampusLocation.create(data),
  findLocationById: (id) => CampusLocation.findById(id),
  saveLocation: (location) => location.save(),
  findClaimableItem: (id) => ItemReport.findById(id),
  findVerificationDetail: (id) => ItemPrivateDetail.findOne({ itemReport: id }),
  listUnlistedItems: async (query) => {
    const filter = { isPubliclyListed: false };
    const [items, total] = await Promise.all([
      ItemReport.find(filter).sort({ createdAt: -1 }).skip(skipFor(query)).limit(query.limit)
        .populate('location', 'name').populate('reporter', 'universityEmail displayName'),
      ItemReport.countDocuments(filter),
    ]);
    const details = await ItemPrivateDetail.find({ itemReport: { $in: items.map((item) => item._id) } });
    return { items, total, details };
  },
};
