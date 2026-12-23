/* eslint-disable no-console */
require('dotenv').config();
const mongoose = require('mongoose');
const { connectDB } = require('./config/db');

const User = require('./models/User');
const Category = require('./models/Category');
const Area = require('./models/Area');
const CollectionRequest = require('./models/CollectionRequest');
const Payment = require('./models/Payment');
const RecyclingCenter = require('./models/RecyclingCenter');
const RecyclingRecord = require('./models/RecyclingRecord');
const Notification = require('./models/Notification');
const Counter = require('./models/Counter');

// Deterministic pseudo-random so the demo data is reproducible.
let seedState = 42;
function rand() {
  seedState = (seedState * 1664525 + 1013904223) % 4294967296;
  return seedState / 4294967296;
}
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const between = (min, max) => Math.round((min + rand() * (max - min)) * 10) / 10;
const daysAgo = (days, hour = 10) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, Math.floor(rand() * 59), 0, 0);
  return d;
};
const daysAhead = (days) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
};
const money = (n) => Math.round(n * 100) / 100;

async function seed() {
  await connectDB();

  console.log('🧹 Clearing existing data...');
  await Promise.all([
    User.deleteMany({}),
    Category.deleteMany({}),
    Area.deleteMany({}),
    CollectionRequest.deleteMany({}),
    Payment.deleteMany({}),
    RecyclingCenter.deleteMany({}),
    RecyclingRecord.deleteMany({}),
    Notification.deleteMany({}),
    Counter.deleteMany({}),
  ]);

  console.log('👤 Creating demo accounts...');
  const admin = await User.create({
    name: 'Sadia Ahmed',
    email: 'admin@ecocollect.com',
    password: 'Admin@123',
    phone: '+880 1700 000001',
    role: 'ADMIN',
    city: 'Dhaka',
  });
  const operator1 = await User.create({
    name: 'Karim Rahman',
    email: 'karim@ecocollect.com',
    password: 'Operator@123',
    phone: '+880 1700 000002',
    role: 'OPERATOR',
    city: 'Dhaka',
  });
  const operator2 = await User.create({
    name: 'Rafiq Hasan',
    email: 'rafiq@ecocollect.com',
    password: 'Operator@123',
    phone: '+880 1700 000003',
    role: 'OPERATOR',
    city: 'Dhaka',
  });
  const customer1 = await User.create({
    name: 'Ayesha Khan',
    email: 'ayesha@example.com',
    password: 'Customer@123',
    phone: '+880 1711 111111',
    role: 'CUSTOMER',
    address: 'House 12, Road 5, Dhanmondi',
    city: 'Dhaka',
  });
  const customer2 = await User.create({
    name: 'Tanvir Islam',
    email: 'tanvir@example.com',
    password: 'Customer@123',
    phone: '+880 1722 222222',
    role: 'CUSTOMER',
    address: 'Flat 4B, Gulshan Avenue',
    city: 'Dhaka',
  });
  const customer3 = await User.create({
    name: 'Nusrat Jahan',
    email: 'nusrat@example.com',
    password: 'Customer@123',
    phone: '+880 1733 333333',
    role: 'CUSTOMER',
    address: 'House 8, Mirpur 10',
    city: 'Dhaka',
  });
  const customers = [customer1, customer2, customer3];
  const operators = [operator1, operator2];

  console.log('🗂️  Creating waste categories...');
  const categoryData = [
    {
      name: 'Plastic',
      description: 'Bottles, containers, packaging and soft plastic. Cleaned and turned into flakes and pellets for new products.',
      image: '/uploads/categories/plastic.svg',
      pricePerKg: 22,
      examples: ['PET bottles', 'Milk jugs', 'Plastic containers', 'Shampoo bottles'],
    },
    {
      name: 'Paper',
      description: 'Newspapers, cardboard, office paper and magazines. Pulped into recycled paper and packaging.',
      image: '/uploads/categories/paper.svg',
      pricePerKg: 12,
      examples: ['Newspaper', 'Cardboard boxes', 'Office paper', 'Magazines'],
    },
    {
      name: 'Glass',
      description: 'Jars and bottles of any color. Melted and reshaped endlessly without losing quality.',
      image: '/uploads/categories/glass.svg',
      pricePerKg: 15,
      examples: ['Glass bottles', 'Jars', 'Broken glassware'],
    },
    {
      name: 'Metal',
      description: 'Cans, tins, foil and scrap metal. High-value recyclables that save huge amounts of energy.',
      image: '/uploads/categories/metal.svg',
      pricePerKg: 35,
      examples: ['Aluminium cans', 'Tin cans', 'Metal foil', 'Scrap metal'],
    },
    {
      name: 'Organic',
      description: 'Kitchen and garden waste composted into fertilizer or processed into biogas.',
      image: '/uploads/categories/organic.svg',
      pricePerKg: 8,
      examples: ['Fruit peels', 'Vegetable scraps', 'Garden trimmings', 'Food waste'],
    },
    {
      name: 'E-Waste',
      description: 'Electronics and appliances containing valuable metals and hazardous chemicals that need certified handling.',
      image: '/uploads/categories/ewaste.svg',
      pricePerKg: 45,
      examples: ['Old phones', 'Chargers & cables', 'Laptops', 'Batteries', 'Small appliances'],
    },
  ];
  const categories = [];
  for (const data of categoryData) {
    categories.push(
      await Category.create({
        ...data,
        slug: data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        createdBy: admin._id,
      })
    );
  }

  console.log('📍 Creating service areas...');
  const areaData = [
    { name: 'Dhanmondi', city: 'Dhaka', description: 'Residential and university area in central Dhaka.' },
    { name: 'Gulshan', city: 'Dhaka', description: 'Business and embassy district.' },
    { name: 'Mirpur', city: 'Dhaka', description: 'Densely populated residential area.' },
    { name: 'Uttara', city: 'Dhaka', description: 'Northern residential sector near the airport.' },
    { name: 'Mohammadpur', city: 'Dhaka', description: 'Western residential area of the capital.' },
    { name: 'Chattogram Sadar', city: 'Chattogram', description: 'Port city center.', active: false },
  ];
  const areas = [];
  for (const data of areaData) {
    areas.push(await Area.create({ active: true, ...data }));
  }
  const activeAreas = areas.filter((a) => a.active);

  console.log('♻️  Creating recycling centers...');
  const centers = await RecyclingCenter.insertMany([
    { name: 'Green Loop Recycling', address: 'BSCIC Industrial Area, Dhaka', city: 'Dhaka' },
    { name: 'EcoWaste Processing Ltd.', address: 'Keraniganj Industrial Zone, Dhaka', city: 'Dhaka' },
    { name: 'Bay Circular Center', address: 'Chattogram EPZ', city: 'Chattogram' },
  ]);

  console.log('📦 Creating collection requests, payments and recycling records...');
  const timeSlots = ['09:00 - 11:00', '11:00 - 13:00', '14:00 - 16:00', '16:00 - 18:00'];
  const streets = ['Road 7, House 21', 'Block C, Lane 3', 'Sector 11, Road 4', 'Mohammadpur Block D', 'Gulshan Circle 2'];

  // [daysAgo, status] - spread across the last ~6 months for good charts.
  const specs = [
    ...Array.from({ length: 10 }, (_, i) => [160 - i * 5, 'COMPLETED']),
    [95, 'PAID'],
    [70, 'PAID'],
    [52, 'AWAITING_PAYMENT'],
    [38, 'AWAITING_PAYMENT'],
    [24, 'AWAITING_PAYMENT'],
    [18, 'COLLECTED'],
    [13, 'COLLECTED'],
    [11, 'SCHEDULED'],
    [8, 'SCHEDULED'],
    [5, 'SCHEDULED'],
    [9, 'APPROVED'],
    [6, 'APPROVED'],
    [2, 'APPROVED'],
    [4, 'REQUESTED'],
    [2, 'REQUESTED'],
    [1, 'REQUESTED'],
    [0, 'REQUESTED'],
    [7, 'REJECTED'],
    [12, 'CANCELLED'],
  ];

  let seq = 0;
  const year = new Date().getFullYear();
  const requests = [];
  for (const [ago, status] of specs) {
    seq += 1;
    const createdAt = daysAgo(ago);
    const customer = pick(customers);
    const area = pick(activeAreas);
    const chosen = [...categories].sort(() => rand() - 0.5).slice(0, 1 + Math.floor(rand() * 3));

    const items = chosen.map((cat) => {
      const estimatedWeight = between(3, 25);
      const isCollected = ['COLLECTED', 'AWAITING_PAYMENT', 'PAID', 'COMPLETED'].includes(status);
      return {
        category: cat._id,
        name: cat.name,
        unitPrice: cat.pricePerKg,
        estimatedWeight,
        actualWeight: isCollected ? money(estimatedWeight * between(0.8, 1.25)) : null,
        description: '',
        image: '',
      };
    });

    const estimatedTotalWeight = money(items.reduce((s, i) => s + i.estimatedWeight, 0));
    const actualTotalWeight = money(items.reduce((s, i) => s + (i.actualWeight || 0), 0));
    const estimatedFee = money(items.reduce((s, i) => s + i.estimatedWeight * i.unitPrice, 0));
    const finalFee = items.some((i) => i.actualWeight !== null)
      ? money(items.reduce((s, i) => s + (i.actualWeight || 0) * i.unitPrice, 0))
      : null;

    const assigned = !['REQUESTED', 'REJECTED', 'CANCELLED'].includes(status);
    const operator = assigned ? pick(operators) : null;
    const scheduled = ['SCHEDULED', 'COLLECTED', 'AWAITING_PAYMENT', 'PAID', 'COMPLETED'].includes(status);

    const request = await CollectionRequest.create({
      requestNumber: `SWC-${year}-${String(seq).padStart(6, '0')}`,
      customer: customer._id,
      categories: items,
      estimatedTotalWeight,
      actualTotalWeight,
      estimatedFee,
      finalFee,
      pickupAddress: `${pick(streets)}, ${area.name}`,
      area: area._id,
      city: area.city,
      preferredDate: daysAhead(Math.max(-ago + 3, -2)),
      preferredTimeSlot: pick(timeSlots),
      instructions: rand() > 0.6 ? 'Please call before arriving. The gate is on the left side.' : '',
      status,
      paymentStatus: ['PAID', 'COMPLETED'].includes(status) ? 'PAID' : 'UNPAID',
      assignedOperator: operator ? operator._id : null,
      approvedAt: assigned ? createdAt : null,
      scheduledDate: scheduled ? daysAgo(ago - 2) : null,
      scheduledTimeSlot: scheduled ? pick(timeSlots) : '',
      scheduledAt: scheduled ? createdAt : null,
      collectedAt: ['COLLECTED', 'AWAITING_PAYMENT', 'PAID', 'COMPLETED'].includes(status) ? daysAgo(ago - 4) : null,
      collectionNotes: ['COLLECTED', 'AWAITING_PAYMENT', 'PAID', 'COMPLETED'].includes(status)
        ? 'Waste collected and weighed on site.'
        : '',
      paidAt: ['PAID', 'COMPLETED'].includes(status) ? daysAgo(ago - 6) : null,
      completedAt: status === 'COMPLETED' ? daysAgo(ago - 8) : null,
      rejectionReason: status === 'REJECTED' ? 'Pickup address is outside the active service area.' : '',
      cancelReason: status === 'CANCELLED' ? 'Customer moved the pickup to another date.' : '',
      cancelledAt: status === 'CANCELLED' ? createdAt : null,
      createdAt,
      updatedAt: createdAt,
    });
    requests.push(request);

    if (['PAID', 'COMPLETED'].includes(status)) {
      const paidAt = daysAgo(ago - 6);
      await Payment.create({
        request: request._id,
        customer: customer._id,
        transactionId: `TXN-SEED-${String(seq).padStart(4, '0')}`,
        amount: finalFee,
        provider: 'DEMO',
        method: pick(['Card', 'bKash', 'Nagad', 'Bank Transfer']),
        status: 'PAID',
        sessionToken: 'seeded',
        verifiedAt: paidAt,
        paidAt,
        createdAt: paidAt,
      });

      if (status === 'COMPLETED') {
        for (const item of items) {
          const recyclable = money((item.actualWeight || 0) * between(0.72, 0.95));
          await RecyclingRecord.create({
            request: request._id,
            category: item.category,
            categoryName: item.name,
            collectedWeight: item.actualWeight,
            recyclableWeight: recyclable,
            nonRecyclableWeight: money((item.actualWeight || 0) - recyclable),
            center: pick(centers)._id,
            notes: 'Sorted at the collection facility.',
            status: 'PROCESSED',
            processedBy: operator._id,
            processedAt: daysAgo(ago - 8),
          });
        }
      }
    }

    if (status === 'AWAITING_PAYMENT' && seq % 2 === 0) {
      await Payment.create({
        request: request._id,
        customer: customer._id,
        transactionId: `TXN-SEED-FAIL-${String(seq).padStart(4, '0')}`,
        amount: finalFee,
        provider: 'DEMO',
        method: 'Card',
        status: 'FAILED',
        sessionToken: 'seeded',
        createdAt: daysAgo(ago - 5),
      });
    }
  }

  await Counter.create({ _id: `request-${year}`, seq });

  console.log('🔔 Creating notifications...');
  const notifications = [];
  for (const customer of customers) {
    const latest = requests.filter((r) => r.customer.toString() === customer._id.toString()).slice(-3);
    for (const r of latest) {
      notifications.push({
        user: customer._id,
        title: 'Request update',
        message: `Request ${r.requestNumber} is now ${r.status.replace(/_/g, ' ').toLowerCase()}.`,
        type: r.status === 'COMPLETED' ? 'RECYCLING' : 'REQUEST',
        link: `/dashboard/requests/${r._id}`,
        read: rand() > 0.5,
      });
    }
  }
  for (const operator of operators) {
    notifications.push({
      user: operator._id,
      title: 'New request assigned',
      message: 'You have new collection requests waiting for scheduling.',
      type: 'APPROVAL',
      link: '/operator/requests',
      read: false,
    });
  }
  notifications.push({
    user: admin._id,
    title: 'Welcome to EcoCollect',
    message: 'The platform is seeded with demo data and ready to explore.',
    type: 'SYSTEM',
    link: '/admin/dashboard',
    read: false,
  });
  await Notification.insertMany(notifications);

  console.log('\n✅ Seed complete!');
  console.log('   Categories: 6 · Areas: 6 · Centers: 3 · Requests: ' + requests.length);
  console.log('\n🔑 Demo credentials');
  console.log('   Admin    : admin@ecocollect.com   / Admin@123');
  console.log('   Operator : karim@ecocollect.com   / Operator@123');
  console.log('   Operator : rafiq@ecocollect.com   / Operator@123');
  console.log('   Customer : ayesha@example.com     / Customer@123');
  console.log('   Customer : tanvir@example.com     / Customer@123');
  console.log('   Customer : nusrat@example.com     / Customer@123\n');
}

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.connection.close();
    if (global.__MEMORY_MONGO__) await global.__MEMORY_MONGO__.stop();
  });
