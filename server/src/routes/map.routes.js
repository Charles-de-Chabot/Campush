const express = require('express');
const router = express.Router();
const mapController = require('../controllers/map.controller');

router.get('/campus', mapController.getCampusData);

module.exports = router;

