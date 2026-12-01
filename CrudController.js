const express = require('express');

// Parent controller: list, show, create, edit, update and delete for one model.
// Each child sets the model and view folder and overrides the small hooks below.
class CrudController {
  constructor({ model, view, base, singular, plural }) {
    this.model = model;      // class used for all database work
    this.view = view;        // folder inside views/
    this.base = base;        // URL prefix, e.g. /customers
    this.singular = singular;
    this.plural = plural;
  }

  // ---- hooks a child class can override -------------------------------------
  async listData(req) { return { [this.plural]: await this.model.list(req.query) }; }
  async showData(row) { return { [this.singular]: row }; }
  async lookups() { return {}; }               // drop-down data for the form
  async validate(body, id) { return this.model.validate(body, id); }
  blank(req) { return {}; }                    // default values for the "new" form
  toForm(row) { return row; }                  // database row -> form values
  extraRoutes(router) {}

  // ---- READ -----------------------------------------------------------------
  index = async (req, res, next) => {
    try {
      res.render(`${this.view}/index`, { title: this.titleCase(this.plural), ...(await this.listData(req)) });
    } catch (e) { next(e); }
  };

  show = async (req, res, next) => {
    try {
      const row = await this.model.find(req.params.id);
      if (!row) return this.notFound(res);
      res.render(`${this.view}/show`, { title: this.heading(row), ...(await this.showData(row)) });
    } catch (e) { next(e); }
  };

  // ---- CREATE ---------------------------------------------------------------
  newForm = async (req, res, next) => {
    try { await this.renderForm(res, { values: this.blank(req), errors: [], isEdit: false }); } catch (e) { next(e); }
  };

  create = async (req, res, next) => {
    try {
      const { errors, clean } = await this.validate(req.body, 0);
      if (errors.length) return this.renderForm(res, { values: req.body, errors, isEdit: false }, 400);
      try {
        await this.model.insert(clean);
      } catch (e) {
        const msg = this.model.friendlyError(e);
        if (!msg) throw e;
        return this.renderForm(res, { values: req.body, errors: [msg], isEdit: false }, 400);
      }
      res.redirect(`${this.base}?notice=${encodeURIComponent(this.model.label + ' added.')}`);
    } catch (e) { next(e); }
  };

  // ---- UPDATE ---------------------------------------------------------------
  editForm = async (req, res, next) => {
    try {
      const row = await this.model.find(req.params.id);
      if (!row) return this.notFound(res);
      await this.renderForm(res, { values: this.toForm(row), errors: [], isEdit: true, id: row[this.model.pk] });
    } catch (e) { next(e); }
  };

  update = async (req, res, next) => {
    try {
      const id = req.params.id;
      if (!(await this.model.find(id))) return this.notFound(res);
      const { errors, clean } = await this.validate(req.body, Number(id));
      if (errors.length) return this.renderForm(res, { values: req.body, errors, isEdit: true, id }, 400);
      try {
        await this.model.updateById(id, clean);
      } catch (e) {
        const msg = this.model.friendlyError(e);
        if (!msg) throw e;
        return this.renderForm(res, { values: req.body, errors: [msg], isEdit: true, id }, 400);
      }
      res.redirect(`${this.base}?notice=${encodeURIComponent(this.model.label + ' updated.')}`);
    } catch (e) { next(e); }
  };

  // ---- DELETE ---------------------------------------------------------------
  destroy = async (req, res, next) => {
    try {
      await this.model.remove(req.params.id);
      res.redirect(`${this.base}?notice=${encodeURIComponent(this.model.label + ' deleted.')}`);
    } catch (e) {
      const msg = this.model.friendlyError(e);
      if (!msg) return next(e);
      res.redirect(`${this.base}?error=${encodeURIComponent(msg)}`);
    }
  };

  // ---- helpers --------------------------------------------------------------
  async renderForm(res, data, status = 200) {
    const title = data.isEdit ? `Edit ${this.singular}` : `Add ${this.singular}`;
    res.status(status).render(`${this.view}/form`, {
      title, base: this.base, ...(await this.lookups()), ...data
    });
  }
  notFound(res) {
    res.status(404).render('error', { title: 'Not found', message: `That ${this.singular} does not exist.` });
  }
  titleCase(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  heading(row) { return `${this.titleCase(this.singular)} ${row[this.model.pk]}`; }

  // Builds the Express router. '/new' must come before '/:id'.
  router() {
    const r = express.Router();
    r.get('/', this.index);
    r.get('/new', this.newForm);
    r.post('/', this.create);
    this.extraRoutes(r);
    r.get('/:id', this.show);
    r.get('/:id/edit', this.editForm);
    r.post('/:id', this.update);
    r.post('/:id/delete', this.destroy);
    return r;
  }
}

module.exports = CrudController;
