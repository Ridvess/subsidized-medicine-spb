const fs = require('fs')
const path = require('path')
const { defineConfig } = require('@vue/cli-service')

/**
 * С 27.10 портал gorzdrav.spb.ru использует сертификат НУЦ Минцифры.
 * Браузеры, которые не доверяют корневому сертификату «Russian Trusted Root CA»,
 * не могут обратиться к API напрямую (ERR_CERT_AUTHORITY_INVALID).
 * Портал eservice.gu.spb.ru выпущен тем же удостоверяющим центром и,
 * кроме того, не отдаёт CORS-заголовки, поэтому из браузера к нему
 * тоже можно обратиться только через прокси.
 *
 * В dev-режиме запросы идут через прокси dev-сервера: Node.js доверяет
 * приложенному корневому сертификату, поэтому браузеру устанавливать его не нужно.
 * В production для этого нужен аналогичный серверный прокси (см. docs/frontend.md).
 */
const trustedCa = fs.readFileSync(path.join(__dirname, 'certs/russian-trusted-root-ca.pem'))

module.exports = defineConfig({
  publicPath: "",
  devServer: {
    proxy: {
      '/gorzdrav-api': {
        target: 'https://gorzdrav.spb.ru',
        changeOrigin: true,
        secure: true,
        ca: trustedCa,
        pathRewrite: { '^/gorzdrav-api': '' },
      },
      /**
       * API поиска лекарств на портале госуслуг Санкт-Петербурга.
       * Сервер отвечает JSON только при наличии «браузерного» Referer,
       * иначе возвращает HTML-страницу портала, поэтому заголовок подставляем здесь.
       */
      '/gu-spb-api': {
        target: 'https://eservice.gu.spb.ru',
        changeOrigin: true,
        secure: true,
        ca: trustedCa,
        pathRewrite: { '^/gu-spb-api': '/portalFront/proxy/async' },
        headers: {
          Referer: 'https://eservice.gu.spb.ru/portalFront/resources/portal.html',
          Accept: 'application/json, text/plain, */*',
        },
      },
    },
  },
})
