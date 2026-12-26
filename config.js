// Firebase web config for Café Lab sync (public by design; access is controlled by firestore.rules).
window.BICA_FIREBASE={
  apiKey:"AIzaSyB-huynQnaZBGmVDCSXHhTDMSndavFgoRk",
  authDomain:"cafe-lab-6fd23.firebaseapp.com",
  projectId:"cafe-lab-6fd23",
  storageBucket:"cafe-lab-6fd23.firebasestorage.app",
  messagingSenderId:"979873187518",
  appId:"1:979873187518:web:572333eebb7ab49762c0ef"
};
// The iPhone app runs at capacitor://localhost. The website's key (above) only accepts requests from the
// website's own addresses, so Google refuses the app with 403 PERMISSION_DENIED. The app uses its own key:
// no website restriction, limited to Identity Toolkit, Token Service and Cloud Firestore (see README).
// Empty would mean the app uses the website's key.
window.BICA_FIREBASE_APP_KEY="AIzaSyBJU6BJFyN5-vM_8kELgEszTg8IWMeJe-I";
if(location.protocol==="capacitor:"&&window.BICA_FIREBASE_APP_KEY)window.BICA_FIREBASE.apiKey=window.BICA_FIREBASE_APP_KEY;
// "Find any coffee" online (functions/). Switch on only when the function and its key are set up: see README.
window.CAFE_FIND={on:false,url:"https://europe-west1-cafe-lab-6fd23.cloudfunctions.net/findCoffee"};
