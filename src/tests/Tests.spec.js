import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/latest/dist/bundle.js';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.0.1/index.js';
import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend, Rate } from 'k6/metrics';

export const getRatingsDuration = new Trend('get_ratings', true);
export const RateContentOK = new Rate('content_OK');

export const options = {
  scenarios: {
    default: {
      executor: 'ramping-vus',
      startVUs: 7,
      stages: [
        { duration: '1m', target: 92 },
        { duration: '1m30s', target: 92 },
        { duration: '1m', target: 0 }
      ],
      gracefulRampDown: '0s',
      gracefulStop: '0s'
    }
  },

  thresholds: {
    get_ratings: ['p(90)<6800'],
    http_req_failed: ['rate<0.25'],
    content_OK: ['rate>0.95']
  }
};

export function handleSummary(data) {
  return {
    './src/output/index.html': htmlReport(data),
    stdout: textSummary(data, {
      indent: ' ',
      enableColors: true
    })
  };
}

export default function () {
  const baseUrl = 'https://quickpizza.grafana.com/api/ratings';

  const params = {
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Token abcdef0123456789'
    }
  };

  const res = http.get(baseUrl, params);

  getRatingsDuration.add(res.timings.duration);

  RateContentOK.add(res.status === 200);

  check(res, {
    'GET Ratings - Status 200': () => res.status === 200
  });

  sleep(1);
}
