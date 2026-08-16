import mongoose from 'mongoose';

mongoose.connect('mongodb://localhost:27017/KrushiBazaar')
  .then(() => mongoose.connection.db.collection('users').updateMany({role: 'society'}, {$set: {name: 'Krushi Vikas Society'}}))
  .then(() => {
    console.log('Updated society name in db');
    process.exit(0);
  })
  .catch(err => {
    console.error(err);
    process.exit(1);
  });
