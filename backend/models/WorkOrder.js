const mongoose = require('mongoose');

const ActivitySchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  action: {
    type: String,
    required: true, // e.g., 'created', 'edited', 'updated status', 'added note'
  },
  details: {
    type: String,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

const WorkOrderSchema = new mongoose.Schema({
  orderNumber: {
    type: String,
    required: true,
    unique: true,
  },
  details: {
    type: String,
    required: true,
  },
  address: {
    type: String,
    required: true,
  },
  workType: {
    type: String,
    required: true,
  },
  clientName: {
    type: String,
    required: true,
  },
  paymentInfo: {
    clientPayment: {
      type: Number,
      required: true,
      default: 0,
    },
    partsPrice: {
      type: Number,
      required: true,
      default: 0,
    },
    workerPayment: {
      type: Number,
      required: true,
      default: 0,
    },
    revenue: {
      type: Number,
      default: 0,
    },
  },
  preferredDate: {
    type: Date,
    required: true,
  },
  media: [{
    type: String, // URLs to S3
  }],
  status: {
    type: String,
    enum: ['Created', 'Ongoing', 'Completed', 'Cancelled'],
    default: 'Created',
  },
  activities: [ActivitySchema],
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// Calculate revenue before saving
WorkOrderSchema.pre('save', function () {
  console.log('Pre-save hook - paymentInfo:', this.paymentInfo);
  this.paymentInfo.revenue = this.paymentInfo.clientPayment - (this.paymentInfo.workerPayment + this.paymentInfo.partsPrice);
  this.updatedAt = Date.now();
  
});

module.exports = mongoose.model('WorkOrder', WorkOrderSchema);
