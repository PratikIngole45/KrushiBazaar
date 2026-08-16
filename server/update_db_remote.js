import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

mongoose.connect(process.env.MONGODB_URI)
  .then(() => mongoose.connection.db.collection('users').updateMany({role: 'society'}, {$set: {name: 'Krushi Vikas Society'}}))
  .then((res) => {
    console.log(`Updated society name in db. Modified: ${res.modifiedCount}`);
    process.exit(0);
  })
  .catch(err => {
    console.error(err);
    process.exit(1);
  });
