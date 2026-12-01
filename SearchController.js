const Customer = require('../models/Customer');

class SearchController {
  index = async (req, res, next) => {
    try {
      const q = (req.query.q || '').trim();
      res.render('search', { title: 'Search', q, results: q ? await Customer.search(q) : [] });
    } catch (e) { next(e); }
  };
}

module.exports = SearchController;
