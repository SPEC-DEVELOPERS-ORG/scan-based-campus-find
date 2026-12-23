import ItemReport from '../../../models/ItemReport.js';
import ItemPrivateDetail from '../../../models/ItemPrivateDetail.js';
export const mongoImageRepository = {
  saveItem: (item) => item.save(),
  populateLocation: (item) => item.populate('location', 'name'),
  findPrivateDetail: (id) => ItemPrivateDetail.findOne({ itemReport: id }),
  findItemByImageKey: (key) => ItemReport.findOne({ 'images.key': key }),
};
