import ItemReport from '../../../models/ItemReport.js';
import ItemPrivateDetail from '../../../models/ItemPrivateDetail.js';
import { skipFor, metaFor } from '../../../utils/pagination.js';

async function page(filter, query, populateReporter = false) {
  let find = ItemReport.find(filter).sort({ createdAt: -1 }).skip(skipFor(query)).limit(query.limit).populate('location', 'name');
  if (populateReporter) find = find.populate('reporter', 'universityEmail displayName');
  const [items, total] = await Promise.all([find, ItemReport.countDocuments(filter)]);
  return { items, meta: metaFor(query, total) };
}

export const mongoItemQueryRepository = {
  searchPublic: (filter, query) => page(filter, query),
  listForReporter: (userId, query) => page({ reporter: userId }, query),
  findById: (id, includeReporter = false) => {
    let find = ItemReport.findById(id).populate('location', 'name');
    if (includeReporter) find = find.populate('reporter', 'universityEmail displayName');
    return find;
  },
  findPrivateDetail: (itemId) => ItemPrivateDetail.findOne({ itemReport: itemId }),
  saveItem: async (item) => { await item.save(); await item.populate('location', 'name'); return item; },
  saveItemOnly: (item) => item.save(),
};
