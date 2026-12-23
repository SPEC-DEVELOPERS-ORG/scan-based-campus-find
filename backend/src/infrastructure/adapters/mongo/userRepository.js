import User from '../../../models/User.js';
export const mongoUserRepository = {
  createUser: (data) => new User(data),
  findByEmail: (email) => User.findOne({ universityEmail: email }),
  findForLogin: (email) => User.findOne({ universityEmail: email }).select('+passwordHash'),
  findForPasswordInvite: (id) => User.findOne({ _id: id, role: 'STUDENT', accountStatus: 'ACTIVE', passwordSet: false })
    .select('+verificationTokenHash +verificationTokenExpiresAt +verificationPurpose'),
  saveUser: (user) => user.save(),
  approveVerifiedUser: (id, fields) => User.updateOne({ _id: id, accountStatus: 'PENDING_VERIFICATION' }, { $set: fields }),
};
