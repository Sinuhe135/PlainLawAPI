const express = require('express');
const router = express.Router();

const userRoute = require('./modules/user/routes.js');
const authRoute = require('./modules/auth/routes.js');
const summaryRoute = require('./modules/summary/routes.js');
const ocrRoute = require('./modules/ocr/routes.js');

router.use('/api/users',userRoute);
router.use('/api/auth',authRoute);
router.use('/api/summaries',summaryRoute);
router.use('/api/ocr', ocrRoute);

module.exports = router;