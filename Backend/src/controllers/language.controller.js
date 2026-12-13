const languageService = require("../services/language.service");
const { sendSuccess } = require("../utils/response");

function getLanguages(req, res) {
  const languages = languageService.listLanguages();
  return sendSuccess(res, {
    languages,
    count: languages.length
  });
}

module.exports = { getLanguages };
