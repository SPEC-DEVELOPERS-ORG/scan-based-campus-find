import ItemReport from '../../../models/ItemReport.js';
import ItemPrivateDetail from '../../../models/ItemPrivateDetail.js';
export const mongoImageRepository = {
  saveItem: async (item) => { await item.save(); await item.populate('location', 'name'); return item; },
  findPrivateDetail: (id) => ItemPrivateDetail.findOne({ itemReport: id }),
  findItemByImageKey: (key) => ItemReport.findOne({ 'images.key': key }),
};
