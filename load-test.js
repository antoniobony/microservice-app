
import http from 'k6/http';
import { sleep } from 'k6';

export const options = {
  stages: [
    { duration: '2m', target: 50 },  
    { duration: '5m', target: 200 }, 
    { duration: '2m', target: 0 },    
  ],
};

export default function () {
  http.get('http://35.194.56.67/api/products');
  sleep(1);
}
// k6 run load-test.js