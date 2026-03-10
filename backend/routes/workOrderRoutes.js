const express = require("express");
const router = express.Router();
const WorkOrder = require("../models/WorkOrder");
const User = require("../models/User");
const { protect, admin } = require("../middleware/auth");
const PDFDocument = require("pdfkit");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const xlsx = require("xlsx");
const {
  sendDeletionVerificationEmail,
  verifyDeletionCode,
  sendStatusUpdateEmail,
  sendWorkOrderCreatedEmail,
} = require("../utils/emailService");

// Configure Multer for local storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(
      null,
      file.fieldname + "-" + uniqueSuffix + path.extname(file.originalname),
    );
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB limit
});

// @desc    Generate Invoice PDF
// @route   GET /api/work-orders/:id/invoice
router.get("/:id/invoice", protect, async (req, res) => {
  try {
    const workOrder = await WorkOrder.findById(req.params.id);
    if (!workOrder)
      return res.status(404).json({ message: "Work order not found" });

    const doc = new PDFDocument({ margin: 50 });
    let filename = `Invoice_${workOrder.orderNumber}.pdf`;

    res.setHeader(
      "Content-disposition",
      'attachment; filename="' + filename + '"',
    );
    res.setHeader("Content-type", "application/pdf");

    doc.pipe(res);

    // Header
    doc.fontSize(25).text("INVOICE", { align: "center" });
    doc.moveDown();

    // Work Order Info
    doc.fontSize(12).text(`Work Order #: ${workOrder.orderNumber}`);
    doc.text(`Client: ${workOrder.clientName}`);
    doc.text(`Work Type: ${workOrder.workType}`);
    doc.text(`Date: ${new Date(workOrder.createdAt).toLocaleDateString()}`);
    doc.text(`Address: ${workOrder.address}`);
    doc.moveDown();

    // Details
    doc.fontSize(14).text("Work Details:", { underline: true });
    doc.fontSize(12).text(workOrder.details);
    doc.moveDown();

    // Financial Table Header
    doc.fontSize(14).text("Financial Summary", { underline: true });
    doc.moveDown();

    // Rows
    const drawRow = (label, value, isBold = false) => {
      doc.fontSize(isBold ? 14 : 12).text(label, { continued: true });
      doc.text(`$${value.toFixed(2)}`, { align: "right" });
    };

    drawRow("Client Payment", workOrder.paymentInfo.clientPayment);
    drawRow("Parts Price", -workOrder.paymentInfo.partsPrice);
    drawRow("Worker Payment", -workOrder.paymentInfo.workerPayment);

    doc.moveDown();
    doc.lineWidth(1).moveTo(50, doc.y).lineTo(550, doc.y).stroke();
    doc.moveDown();

    drawRow("Total Revenue", workOrder.paymentInfo.revenue, true);

    doc.end();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get dashboard stats
// @route   GET /api/work-orders/stats
router.get("/stats", protect, async (req, res) => {
  try {
    const total = await WorkOrder.countDocuments();
    const pending = await WorkOrder.countDocuments({
      status: { $in: ["Created", "Ongoing"] },
    });
    const completed = await WorkOrder.countDocuments({ status: "Completed" });

    const { clientName, startDate, endDate } = req.query;
    let query = {};
    if (clientName) {
      query.clientName = { $regex: clientName, $options: "i" };
    }
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        query.createdAt.$lte = new Date(endDate);
      }
    }
    const workOrders = await WorkOrder.find(query);
    const totalRevenue = workOrders.reduce(
      (acc, order) => acc + (order.paymentInfo.revenue || 0),
      0,
    );

    res.json({
      total,
      pending,
      completed,
      totalRevenue,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get work order by ID
// @route   GET /api/work-orders/:id
router.get("/:id", protect, async (req, res) => {
  try {
    const workOrder = await WorkOrder.findById(req.params.id).populate(
      "activities.user",
      "name",
    );
    if (workOrder) {
      res.json(workOrder);
    } else {
      res.status(404).json({ message: "Work order not found" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Create new work order with media
// @route   POST /api/work-orders
router.post("/", protect, upload.array("media", 100), async (req, res) => {
  try {
    console.log("POST /api/work-orders - Body:", req.body);
    console.log("POST /api/work-orders - Files:", req.files);
    const body = req.body;
    // Handle nested paymentInfo if sent as stringified JSON or individual fields
    if (typeof body.paymentInfo === "string") {
      body.paymentInfo = JSON.parse(body.paymentInfo);
    }

    const workOrder = new WorkOrder(body);

    // Add uploaded files
    if (req.files) {
      workOrder.media = req.files.map((file) => `/uploads/${file.filename}`);
    }

    // Track activity
    workOrder.activities.push({
      user: req.user._id,
      action: "created",
      details: "Work order created with local media storage",
    });

    const savedWorkOrder = await workOrder.save();

    // Send email notification
    await sendWorkOrderCreatedEmail(
      req.user.email,
      savedWorkOrder.orderNumber,
      savedWorkOrder.clientName,
    );

    res.status(201).json(savedWorkOrder);
  } catch (error) {
    console.error("Error creating work order:", error);
    res.status(400).json({ message: error.message });
  }
});

// @desc    Get all work orders
router.get("/", protect, async (req, res) => {
  try {
    const { clientName, startDate, endDate } = req.query;
    let query = {};
    if (clientName) {
      query.clientName = { $regex: clientName, $options: "i" };
    }
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        query.createdAt.$lte = new Date(endDate);
      }
    }
    const workOrders = await WorkOrder.find(query)
      .sort({ createdAt: -1 })
      .populate("activities.user", "name");
    res.json(workOrders);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Update work order
router.put("/:id", protect, upload.array("media", 100), async (req, res) => {
  try {
    const workOrder = await WorkOrder.findById(req.params.id);

    if (workOrder) {
      console.log("POST /api/work-orders - Body:", req.body);
      console.log("POST /api/work-orders - Files:", req.files);
      const body = req.body;
      if (typeof body.paymentInfo === "string") {
        body.paymentInfo = JSON.parse(body.paymentInfo);
      }

      Object.assign(workOrder, body);

      if (req.files && req.files.length > 0) {
        const newMedia = req.files.map((file) => `/uploads/${file.filename}`);
        workOrder.media = [...workOrder.media, ...newMedia];
      }

      workOrder.activities.push({
        user: req.user._id,
        action: "edited",
        details: "Work order updated",
      });

      const updatedWorkOrder = await workOrder.save();
      res.json(updatedWorkOrder);
    } else {
      res.status(404).json({ message: "Work order not found" });
    }
  } catch (error) {
    console.error("Error creating work order:", error);
    res.status(400).json({ message: error.message });
  }
});

// @desc    Update status
router.patch("/:id/status", protect, async (req, res) => {
  const { status, details } = req.body;
  try {
    const workOrder = await WorkOrder.findById(req.params.id);
    if (workOrder) {
      workOrder.status = status;
      workOrder.activities.push({
        user: req.user._id,
        action: "updated status",
        details: `Status updated to ${status}. ${details || ""}`,
      });
      const updatedWorkOrder = await workOrder.save();

      // Send email notification
      await sendStatusUpdateEmail(
        req.user.email,
        workOrder.orderNumber,
        status,
        workOrder.clientName,
      );

      res.json(updatedWorkOrder);
    } else {
      res.status(404).json({ message: "Work order not found" });
    }
  } catch (error) {
    console.error("Error creating work order:", error);
    res.status(400).json({ message: error.message });
  }
});

// @desc    Request deletion verification
// @route   POST /api/work-orders/:id/request-deletion
router.post("/:id/request-deletion", protect, async (req, res) => {
  try {
    const workOrder = await WorkOrder.findById(req.params.id);
    if (!workOrder) {
      return res.status(404).json({ message: "Work order not found" });
    }

    const result = await sendDeletionVerificationEmail(
      req.user.email,
      workOrder.orderNumber,
    );

    if (result.success) {
      res.json({ message: "Verification code sent to your email" });
    } else {
      res.status(500).json({ message: "Failed to send verification email" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Delete work order with verification
// @route   DELETE /api/work-orders/:id/verify-delete
router.delete("/:id/verify-delete", protect, admin, async (req, res) => {
  const { verificationCode } = req.body;
  try {
    const workOrder = await WorkOrder.findById(req.params.id);
    if (!workOrder) {
      return res.status(404).json({ message: "Work order not found" });
    }

    // Verify the code
    const verification = verifyDeletionCode(
      req.user.email,
      workOrder.orderNumber,
      verificationCode,
    );

    if (!verification.valid) {
      return res.status(400).json({ message: verification.message });
    }

    // Delete local files
    workOrder.media.forEach((filePath) => {
      const fullPath = path.join(__dirname, "..", filePath);
      if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    });

    await workOrder.deleteOne();
    res.json({ message: "Work order deleted successfully" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Get Financial Reports
// @route   GET /api/work-orders/reports/financials
router.get("/reports/financials", protect, async (req, res) => {
  try {
    const { clientName, startDate, endDate } = req.query;
    let query = {};
    if (clientName) {
      query.clientName = { $regex: clientName, $options: "i" };
    }
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        query.createdAt.$lte = new Date(endDate);
      }
    }
    const workOrders = await WorkOrder.find(query).sort({ createdAt: -1 });

    // Client Payment Trends
    const clientPaymentTrends = {};
    const workerPaymentTrends = {};
    const partsPriceTrends = {};

    workOrders.forEach((order) => {
      const date = new Date(order.createdAt).toLocaleDateString();

      clientPaymentTrends[date] =
        (clientPaymentTrends[date] || 0) + order.paymentInfo.clientPayment;
      workerPaymentTrends[date] =
        (workerPaymentTrends[date] || 0) + order.paymentInfo.workerPayment;
      partsPriceTrends[date] =
        (partsPriceTrends[date] || 0) + order.paymentInfo.partsPrice;
    });

    // Summary Statistics
    const totalClientPayment = workOrders.reduce(
      (sum, order) => sum + order.paymentInfo.clientPayment,
      0,
    );
    const totalWorkerPayment = workOrders.reduce(
      (sum, order) => sum + order.paymentInfo.workerPayment,
      0,
    );
    const totalPartsPrice = workOrders.reduce(
      (sum, order) => sum + order.paymentInfo.partsPrice,
      0,
    );
    const totalRevenue = workOrders.reduce(
      (sum, order) => sum + order.paymentInfo.revenue,
      0,
    );

    res.json({
      summary: {
        totalClientPayment,
        totalWorkerPayment,
        totalPartsPrice,
        totalRevenue,
        totalOrders: workOrders.length,
      },
      trends: {
        clientPayment: clientPaymentTrends,
        workerPayment: workerPaymentTrends,
        partsPrice: partsPriceTrends,
      },
      byStatus: {
        created: workOrders.filter((o) => o.status === "Created").length,
        ongoing: workOrders.filter((o) => o.status === "Ongoing").length,
        completed: workOrders.filter((o) => o.status === "Completed").length,
        cancelled: workOrders.filter((o) => o.status === "Cancelled").length,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Export Reports to Excel
// @route   GET /api/work-orders/export/excel
router.get("/export/excel", protect, async (req, res) => {
  try {
    const { clientName, startDate, endDate } = req.query;
    let query = {};
    if (clientName) {
      query.clientName = { $regex: clientName, $options: "i" };
    }
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        query.createdAt.$lte = new Date(endDate);
      }
    }
    const workOrders = await WorkOrder.find(query).sort({ createdAt: -1 });

    // Prepare data for Excel
    const excelData = workOrders.map((order) => ({
      "Order Number": order.orderNumber,
      "Client Name": order.clientName,
      "Work Type": order.workType,
      Address: order.address,
      Status: order.status,
      "Client Payment": order.paymentInfo.clientPayment,
      "Parts Price": order.paymentInfo.partsPrice,
      "Worker Payment": order.paymentInfo.workerPayment,
      Revenue: order.paymentInfo.revenue,
      "Date Created": new Date(order.createdAt).toLocaleDateString(),
    }));

    // Create workbook and worksheet
    const worksheet = xlsx.utils.json_to_sheet(excelData);
    const workbook = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, worksheet, "Work Orders");

    // Set column widths
    const columnWidths = [
      { wch: 15 },
      { wch: 20 },
      { wch: 20 },
      { wch: 20 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
      { wch: 15 },
    ];
    worksheet["!cols"] = columnWidths;

    // Send file
    res.setHeader(
      "Content-Disposition",
      "attachment; filename=WorkOrders_Report.xlsx",
    );
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );

    xlsx.write(workbook, {
      Workbook: workbook,
      type: "buffer",
      bookType: "xlsx",
    });
    const buf = xlsx.write(workbook, { type: "buffer", bookType: "xlsx" });
    res.send(buf);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Export Reports to PDF
// @route   GET /api/work-orders/export/pdf
router.get("/export/pdf", protect, async (req, res) => {
  try {
    const { clientName, startDate, endDate } = req.query;
    let query = {};
    if (clientName) {
      query.clientName = { $regex: clientName, $options: "i" };
    }
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) {
        query.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        query.createdAt.$lte = new Date(endDate);
      }
    }
    const workOrders = await WorkOrder.find(query).sort({ createdAt: -1 });

    const doc = new PDFDocument({ margin: 40 });
    const filename = `WorkOrders_Report_${new Date().getTime()}.pdf`;

    res.setHeader("Content-disposition", `attachment; filename="${filename}"`);
    res.setHeader("Content-type", "application/pdf");

    doc.pipe(res);

    // Title
    doc.fontSize(24).text("WORK ORDERS REPORT", { align: "center" });
    doc.fontSize(12).text(`Generated on: ${new Date().toLocaleDateString()}`, {
      align: "center",
    });
    doc.moveDown();

    // Summary Stats
    const totalClientPayment = workOrders.reduce(
      (sum, order) => sum + order.paymentInfo.clientPayment,
      0,
    );
    const totalWorkerPayment = workOrders.reduce(
      (sum, order) => sum + order.paymentInfo.workerPayment,
      0,
    );
    const totalPartsPrice = workOrders.reduce(
      (sum, order) => sum + order.paymentInfo.partsPrice,
      0,
    );
    const totalRevenue = workOrders.reduce(
      (sum, order) => sum + order.paymentInfo.revenue,
      0,
    );

    doc.fontSize(14).text("FINANCIAL SUMMARY", { underline: true });
    doc.fontSize(11);
    doc.text(`Total Client Payment: $${totalClientPayment.toFixed(2)}`);
    doc.text(`Total Worker Payment: $${totalWorkerPayment.toFixed(2)}`);
    doc.text(`Total Parts Price: $${totalPartsPrice.toFixed(2)}`);
    doc.text(`Total Revenue: $${totalRevenue.toFixed(2)}`, { bold: true });
    doc.moveDown();

    // Table Header
    doc.fontSize(12).text("DETAILED WORK ORDERS", { underline: true });
    doc.moveDown();

    // Table data
    let yPosition = doc.y;
    const pageHeight = doc.page.height;
    const margin = 40;
    const lineHeight = 15;

    workOrders.slice(0, 20).forEach((order) => {
      if (yPosition > pageHeight - margin - 50) {
        doc.addPage();
        yPosition = margin;
      }

      doc.fontSize(10);
      doc.text(
        `Order #${order.orderNumber} | Client: ${order.clientName} | Status: ${order.status}`,
        {
          x: margin,
          y: yPosition,
          width: 500,
        },
      );
      yPosition += lineHeight;

      doc.text(`Details: ${order.details.substring(0, 60)}...`, {
        x: margin,
        y: yPosition,
        width: 500,
      });
      yPosition += lineHeight;

      doc.text(
        `Revenue: $${order.paymentInfo.revenue.toFixed(2)} | Date: ${new Date(order.createdAt).toLocaleDateString()}`,
        {
          x: margin,
          y: yPosition,
          width: 500,
        },
      );
      yPosition += lineHeight * 1.5;
    });

    doc.end();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

// @desc    Delete work order (legacy - now requires verification)
router.delete("/:id", protect, admin, async (req, res) => {
  try {
    const workOrder = await WorkOrder.findById(req.params.id);
    if (workOrder) {
      // Optional: Delete local files when order is removed
      workOrder.media.forEach((filePath) => {
        const fullPath = path.join(__dirname, "..", filePath);
        if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
      });
      await workOrder.deleteOne();
      res.json({ message: "Work order removed" });
    } else {
      res.status(404).json({ message: "Work order not found" });
    }
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
});

module.exports = router;
