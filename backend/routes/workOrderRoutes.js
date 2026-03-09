const express = require('express');
const router = express.Router();
const WorkOrder = require('../models/WorkOrder');
const { protect, admin } = require('../middleware/auth');
const PDFDocument = require('pdfkit');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Configure Multer for local storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit
});

// @desc    Generate Invoice PDF
// @route   GET /api/work-orders/:id/invoice
router.get('/:id/invoice', protect, async (req, res) => {
  try {
    const workOrder = await WorkOrder.findById(req.params.id);
    if (!workOrder) return res.status(404).json({ message: 'Work order not found' });

    const doc = new PDFDocument({ margin: 50 });
    let filename = `Invoice_${workOrder.orderNumber}.pdf`;

    res.setHeader('Content-disposition', 'attachment; filename="' + filename + '"');
    res.setHeader('Content-type', 'application/pdf');

    doc.pipe(res);

    // Header
    doc.fontSize(25).text('INVOICE', { align: 'center' });
    doc.moveDown();

    // Work Order Info
    doc.fontSize(12).text(`Work Order #: ${workOrder.orderNumber}`);
    doc.text(`Client: ${workOrder.clientName}`);
    doc.text(`Work Type: ${workOrder.workType}`);
    doc.text(`Date: ${new Date(workOrder.createdAt).toLocaleDateString()}`);
    doc.text(`Address: ${workOrder.address}`);
    doc.moveDown();

    // Details
    doc.fontSize(14).text('Work Details:', { underline: true });
    doc.fontSize(12).text(workOrder.details);
    doc.moveDown();

    // Financial Table Header
    doc.fontSize(14).text('Financial Summary', { underline: true });
    doc.moveDown();
    
    // Rows
    const drawRow = (label, value, isBold = false) => {
      doc.fontSize(isBold ? 14 : 12).text(label, { continued: true });
      doc.text(`$${value.toFixed(2)}`, { align: 'right' });
    };

    drawRow('Client Payment', workOrder.paymentInfo.clientPayment);
    drawRow('Parts Price', -workOrder.paymentInfo.partsPrice);
    drawRow('Worker Payment', -workOrder.paymentInfo.workerPayment);
    
    doc.moveDown();
    doc.lineWidth(1).moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown();
    
    drawRow('Total Revenue', workOrder.paymentInfo.revenue, true);

    doc.end();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get dashboard stats
// @route   GET /api/work-orders/stats
router.get('/stats', protect, async (req, res) => {
  try {
    const total = await WorkOrder.countDocuments();
    const pending = await WorkOrder.countDocuments({ status: { $in: ['Created', 'Ongoing'] } });
    const completed = await WorkOrder.countDocuments({ status: 'Completed' });
    
    const workOrders = await WorkOrder.find();
    const totalRevenue = workOrders.reduce((acc, order) => acc + (order.paymentInfo.revenue || 0), 0);

    res.json({
      total,
      pending,
      completed,
      totalRevenue
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get work order by ID
// @route   GET /api/work-orders/:id
router.get('/:id', protect, async (req, res) => {
  try {
    const workOrder = await WorkOrder.findById(req.params.id).populate('activities.user', 'name');
    if (workOrder) {
      res.json(workOrder);
    } else {
      res.status(404).json({ message: 'Work order not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Create new work order with media
// @route   POST /api/work-orders
router.post('/', protect, upload.array('media', 10), async (req, res) => {
  try {
    const body = req.body;
    // Handle nested paymentInfo if sent as stringified JSON or individual fields
    if (typeof body.paymentInfo === 'string') {
      body.paymentInfo = JSON.parse(body.paymentInfo);
    }

    const workOrder = new WorkOrder(body);
    
    // Add uploaded files
    if (req.files) {
      workOrder.media = req.files.map(file => `/uploads/${file.filename}`);
    }

    // Track activity
    workOrder.activities.push({
      user: req.user._id,
      action: 'created',
      details: 'Work order created with local media storage',
    });

    const savedWorkOrder = await workOrder.save();
    res.status(201).json(savedWorkOrder);
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// @desc    Get all work orders
router.get('/', protect, async (req, res) => {
  try {
    const workOrders = await WorkOrder.find().sort({ createdAt: -1 }).populate('activities.user', 'name');
    res.json(workOrders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Update work order
router.put('/:id', protect, upload.array('media', 10), async (req, res) => {
  try {
    const workOrder = await WorkOrder.findById(req.params.id);

    if (workOrder) {
      const body = req.body;
      if (typeof body.paymentInfo === 'string') {
        body.paymentInfo = JSON.parse(body.paymentInfo);
      }

      Object.assign(workOrder, body);
      
      if (req.files && req.files.length > 0) {
        const newMedia = req.files.map(file => `/uploads/${file.filename}`);
        workOrder.media = [...workOrder.media, ...newMedia];
      }

      workOrder.activities.push({
        user: req.user._id,
        action: 'edited',
        details: 'Work order updated',
      });

      const updatedWorkOrder = await workOrder.save();
      res.json(updatedWorkOrder);
    } else {
      res.status(404).json({ message: 'Work order not found' });
    }
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// @desc    Update status
router.patch('/:id/status', protect, async (req, res) => {
  const { status, details } = req.body;
  try {
    const workOrder = await WorkOrder.findById(req.params.id);
    if (workOrder) {
      workOrder.status = status;
      workOrder.activities.push({
        user: req.user._id,
        action: 'updated status',
        details: `Status updated to ${status}. ${details || ''}`,
      });
      const updatedWorkOrder = await workOrder.save();
      res.json(updatedWorkOrder);
    } else {
      res.status(404).json({ message: 'Work order not found' });
    }
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

// @desc    Delete work order
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    const workOrder = await WorkOrder.findById(req.params.id);
    if (workOrder) {
      // Optional: Delete local files when order is removed
      workOrder.media.forEach(filePath => {
        const fullPath = path.join(__dirname, '..', filePath);
        if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
      });
      await workOrder.deleteOne();
      res.json({ message: 'Work order removed' });
    } else {
      res.status(404).json({ message: 'Work order not found' });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
