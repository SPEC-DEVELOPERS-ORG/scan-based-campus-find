// ItemPrivateDetail.js - details only the reporter and administrators may see:
// the private description and the verification questions for a found item.
import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema({
  questionText: { type: String, required: true, trim: true, minlength: 5, maxlength: 200 },
});

const detailSchema = new mongoose.Schema(
  {
    itemReport: { type: mongoose.Schema.Types.ObjectId, ref: 'ItemReport', required: true, unique: true },
    privateDescription: { type: String, trim: true, maxlength: 1000 },
    verificationQuestions: { type: [questionSchema], default: [] },
  },
  { timestamps: true }
);

export default mongoose.model('ItemPrivateDetail', detailSchema);
