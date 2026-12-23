import CampusLocation from '../../../models/CampusLocation.js';
import ItemReport from '../../../models/ItemReport.js';
import ItemPrivateDetail from '../../../models/ItemPrivateDetail.js';

export const mongoItemRepository = {
  findLocationById: (id) => CampusLocation.findById(id),
  createReport: (data) => ItemReport.create(data),
  createPrivateDetail: (data) => ItemPrivateDetail.create(data),
  deleteReport: (id) => ItemReport.deleteOne({ _id: id }),
  closeOpenReportsForUser: (userId) => ItemReport.updateMany({ reporter: userId, status: 'OPEN' }, { $set: { status: 'CLOSED' } }),
};
