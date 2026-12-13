const { LANGUAGES } = require("../constants/languages");

class LanguageService {
  listLanguages() {
    return Object.values(LANGUAGES).map(({ id, name, aliases, extension, compiled, timeoutMs }) => ({
      id,
      name,
      aliases,
      extension,
      compiled,
      timeoutMs
    }));
  }

  getLanguageById(id) {
    return LANGUAGES[id] || null;
  }
}

module.exports = new LanguageService();
