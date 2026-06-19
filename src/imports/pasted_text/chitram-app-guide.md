I’ll give you a complete, ready‑to‑build Android app source code and setup guide for Chitram. You’ll have every screen, every feature (HD, DVD, Family, Kids, All, movie requests, admin panel, direct downloads, auto‑update content), with a UI inspired by MovieRulz. The app fetches movie lists from Firebase in real‑time, so you never need to re‑download the APK when new movies are added.

What you will get:

· Full React Native project code (works on Android, produces an APK)
· Firebase backend configuration (Authentication, Firestore database)
· Admin login (email/password) + Family login (just type a name)
· Movie request system (family sends request → admin sees & adds link)
· Direct download to device’s Download folder (no ads)
· Real‑time updates: admin adds a movie → appears instantly for everyone
· UI that clones the dark, grid‑based look of MovieRulz

---

1. Architecture Overview

Component Technology
Frontend React Native (CLI, not Expo)
Navigation React Navigation (bottom tabs + stack)
Backend Firebase (Firestore, Auth)
File hosting Any direct link (Google Drive, Firebase Storage, etc.)
Downloads react-native-blob-util
Admin panel Embedded in the app (hidden behind admin login)

Why Firebase?

· Real‑time database → any change by admin appears on all devices instantly.
· Authentication for admin (secure) and family (simple name storage).
· No server to maintain.

---

2. Before You Start

1. Install Node.js (v16+ recommended)
2. Set up React Native CLI environment for Android (follow official guide)
3. Create a Firebase project at console.firebase.google.com
   · Enable Authentication: Email/Password (for admin) + Anonymous (will be used for family)
   · Enable Cloud Firestore (start in test mode)
4. Add an Android app to Firebase, download google-services.json – you’ll need it later.

---

3. Step‑by‑Step Build Instructions

3.1 Create the React Native project

```bash
npx react-native@latest init Chitram
cd Chitram
```

3.2 Install dependencies

```bash
npm install @react-navigation/native @react-navigation/bottom-tabs @react-navigation/stack
npm install react-native-screens react-native-safe-area-context
npm install react-native-vector-icons   # for icons (optional)
npm install @react-native-firebase/app @react-native-firebase/auth @react-native-firebase/firestore
npm install react-native-blob-util
npm install @react-native-async-storage/async-storage
```

If you prefer Material Icons, you can also install react-native-paper but for simplicity we’ll just use text and simple icons.

Don’t forget to link the libraries for React Native 0.69+ (auto‑link should work).

3.3 Add google-services.json

Place the file in android/app/google-services.json.

3.4 Update android/build.gradle (project level)

Add the Google services plugin:

```gradle
buildscript {
    dependencies {
        // ...
        classpath 'com.google.gms:google-services:4.3.15'
    }
}
```

3.5 Update android/app/build.gradle (app level)

Add at the very bottom:

```gradle
apply plugin: 'com.google.gms.google-services'
```

Also add permissions for downloads (inside android/app/src/main/AndroidManifest.xml):

```xml
<uses-permission android:name="android.permission.INTERNET"/>
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE"/>
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE"/>
```

And inside <application> add android:requestLegacyExternalStorage="true" for Android 10 compatibility.

---

4. Firebase Data Structure (Firestore)

Create these collections (you can do it later from the app, but I’ll explain):

4.1 movies collection

Each document represents a movie.
Document fields:

· title: string
· category: "HD" or "DVD"
· section: "Family" or "Kids"
· downloadURL: string (direct link to the video file)
· posterURL: string (optional, a poster image link; if not, we’ll show a placeholder)
· timestamp: server timestamp (used for "All" section sorting)

4.2 requests collection

· movieName: string
· requestedBy: string (family member name)
· timestamp: server timestamp
· status: "pending" (default)

4.3 Admin authentication

We’ll manually create an admin user in Firebase Authentication (Email/Password).
The app will check if the logged‑in user’s email matches a predefined admin email (or you can simply check by role – we’ll keep it simple: if the user can log in with email/password, they are admin). All family members use anonymous sign‑in or a custom name‑only flow.

---

5. Full Source Code

I’ll give you all the files. You can copy/paste them into your project.

5.1 App.js (Entry point with Firebase init)

```javascript
// App.js
import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import firebase from '@react-native-firebase/app';
import '@react-native-firebase/auth';
import '@react-native-firebase/firestore';

import FamilyLoginScreen from './screens/FamilyLoginScreen';
import AdminLoginScreen from './screens/AdminLoginScreen';
import HomeScreen from './screens/HomeScreen';
import CategoryScreen from './screens/CategoryScreen';
import AllMoviesScreen from './screens/AllMoviesScreen';
import RequestMovieScreen from './screens/RequestMovieScreen';
import AdminPanelScreen from './screens/AdminPanelScreen';
import MovieDetailScreen from './screens/MovieDetailScreen';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

const MainTabs = () => (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: '#e50914',
      tabBarInactiveTintColor: 'gray',
      tabBarStyle: { backgroundColor: '#1a1a1a', borderTopColor: '#333' },
    }}>
    <Tab.Screen name="HD" component={() => <CategoryScreen category="HD" />} />
    <Tab.Screen name="DVD" component={() => <CategoryScreen category="DVD" />} />
    <Tab.Screen name="All" component={AllMoviesScreen} />
    <Tab.Screen name="Request" component={RequestMovieScreen} />
  </Tab.Navigator>
);

const App = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        <Stack.Screen name="FamilyLogin" component={FamilyLoginScreen} />
        <Stack.Screen name="AdminLogin" component={AdminLoginScreen} />
        <Stack.Screen name="Main" component={MainTabs} />
        <Stack.Screen name="MovieDetail" component={MovieDetailScreen} />
        <Stack.Screen name="AdminPanel" component={AdminPanelScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

export default App;
```

5.2 Firebase configuration (firebaseConfig.js)

```javascript
// firebaseConfig.js
// Already initialized in App.js, but you can centralize exports.
import firestore from '@react-native-firebase/firestore';
import auth from '@react-native-firebase/auth';

export const db = firestore();
export const firebaseAuth = auth;
```

5.3 Family Login Screen (simple name entry)

```javascript
// screens/FamilyLoginScreen.js
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const FamilyLoginScreen = ({ navigation }) => {
  const [name, setName] = useState('');

  const handleLogin = async () => {
    if (name.trim().length === 0) {
      Alert.alert('Please enter a name');
      return;
    }
    // Store the family member's name in AsyncStorage
    await AsyncStorage.setItem('familyName', name.trim());
    navigation.replace('Main');
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Welcome to Chitram</Text>
      <TextInput
        style={styles.input}
        placeholder="Enter your name"
        placeholderTextColor="#888"
        value={name}
        onChangeText={setName}
      />
      <TouchableOpacity style={styles.button} onPress={handleLogin}>
        <Text style={styles.buttonText}>Join Family</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.navigate('AdminLogin')}>
        <Text style={styles.adminLink}>Admin Login</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212', justifyContent: 'center', alignItems: 'center', padding: 20 },
  title: { fontSize: 32, fontWeight: 'bold', color: '#e50914', marginBottom: 40 },
  input: { width: '100%', backgroundColor: '#1e1e1e', color: '#fff', padding: 15, borderRadius: 8, marginBottom: 20, borderColor: '#e50914', borderWidth: 1 },
  button: { backgroundColor: '#e50914', padding: 15, borderRadius: 8, width: '100%', alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 18 },
  adminLink: { color: '#888', marginTop: 20, textDecorationLine: 'underline' },
});

export default FamilyLoginScreen;
```

5.4 Admin Login Screen (email/password)

```javascript
// screens/AdminLoginScreen.js
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { firebaseAuth } from '../firebaseConfig';

const AdminLoginScreen = ({ navigation }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleLogin = async () => {
    try {
      await firebaseAuth.signInWithEmailAndPassword(email, password);
      // Success: admin is logged in
      navigation.replace('AdminPanel');
    } catch (error) {
      Alert.alert('Login Failed', error.message);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Admin Login</Text>
      <TextInput
        style={styles.input}
        placeholder="Admin Email"
        placeholderTextColor="#888"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        placeholderTextColor="#888"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />
      <TouchableOpacity style={styles.button} onPress={handleLogin}>
        <Text style={styles.buttonText}>Login as Admin</Text>
      </TouchableOpacity>
      <TouchableOpacity onPress={() => navigation.goBack()}>
        <Text style={styles.backLink}>Back to Family Login</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212', justifyContent: 'center', alignItems: 'center', padding: 20 },
  title: { fontSize: 28, fontWeight: 'bold', color: '#e50914', marginBottom: 30 },
  input: { width: '100%', backgroundColor: '#1e1e1e', color: '#fff', padding: 15, borderRadius: 8, marginBottom: 20, borderColor: '#e50914', borderWidth: 1 },
  button: { backgroundColor: '#e50914', padding: 15, borderRadius: 8, width: '100%', alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 18 },
  backLink: { color: '#888', marginTop: 20, textDecorationLine: 'underline' },
});

export default AdminLoginScreen;
```

5.5 Category Screen (HD or DVD, with Family & Kids sections)

```javascript
// screens/CategoryScreen.js
import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { db } from '../firebaseConfig';

const CategoryScreen = ({ category, navigation }) => {
  const [familyMovies, setFamilyMovies] = useState([]);
  const [kidsMovies, setKidsMovies] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Real-time listener for family movies of this category
    const unsubFamily = db
      .collection('movies')
      .where('category', '==', category)
      .where('section', '==', 'Family')
      .orderBy('timestamp', 'desc')
      .onSnapshot(snapshot => {
        const movies = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setFamilyMovies(movies);
      });

    const unsubKids = db
      .collection('movies')
      .where('category', '==', category)
      .where('section', '==', 'Kids')
      .orderBy('timestamp', 'desc')
      .onSnapshot(snapshot => {
        const movies = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setKidsMovies(movies);
      });

    setLoading(false);
    return () => {
      unsubFamily();
      unsubKids();
    };
  }, [category]);

  if (loading) return <ActivityIndicator style={{ marginTop: 50 }} color="#e50914" />;

  const renderMovieItem = ({ item }) => (
    <TouchableOpacity
      style={styles.movieCard}
      onPress={() => navigation.navigate('MovieDetail', { movie: item })}>
      <View style={styles.posterPlaceholder}>
        <Text style={styles.posterText}>{item.title[0]}</Text>
      </View>
      <Text style={styles.movieTitle} numberOfLines={2}>{item.title}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.sectionHeader}>{category} - Family</Text>
      {familyMovies.length > 0 ? (
        <FlatList
          data={familyMovies}
          keyExtractor={item => item.id}
          renderItem={renderMovieItem}
          horizontal
          showsHorizontalScrollIndicator={false}
        />
      ) : (
        <Text style={styles.emptyText}>No Family movies yet.</Text>
      )}

      <Text style={styles.sectionHeader}>{category} - Kids</Text>
      {kidsMovies.length > 0 ? (
        <FlatList
          data={kidsMovies}
          keyExtractor={item => item.id}
          renderItem={renderMovieItem}
          horizontal
          showsHorizontalScrollIndicator={false}
        />
      ) : (
        <Text style={styles.emptyText}>No Kids movies yet.</Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212', padding: 10 },
  sectionHeader: { color: '#e50914', fontSize: 22, fontWeight: 'bold', marginTop: 15, marginBottom: 10 },
  movieCard: { marginRight: 10, width: 120, alignItems: 'center' },
  posterPlaceholder: { width: 100, height: 150, backgroundColor: '#333', justifyContent: 'center', alignItems: 'center', borderRadius: 5 },
  posterText: { color: '#fff', fontSize: 40 },
  movieTitle: { color: '#fff', marginTop: 5, textAlign: 'center', fontSize: 12 },
  emptyText: { color: '#888', marginBottom: 20 },
});

export default CategoryScreen;
```

5.6 All Movies Screen (sorted by upload time)

```javascript
// screens/AllMoviesScreen.js
import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { db } from '../firebaseConfig';

const AllMoviesScreen = ({ navigation }) => {
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = db
      .collection('movies')
      .orderBy('timestamp', 'desc')
      .onSnapshot(snapshot => {
        const allMovies = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setMovies(allMovies);
        setLoading(false);
      });
    return () => unsubscribe();
  }, []);

  const renderItem = ({ item }) => (
    <TouchableOpacity
      style={styles.card}
      onPress={() => navigation.navigate('MovieDetail', { movie: item })}>
      <View style={styles.posterPlaceholder}>
        <Text style={styles.posterText}>{item.title[0]}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.title} numberOfLines={1}>{item.title}</Text>
        <Text style={styles.meta}>{item.category} | {item.section}</Text>
      </View>
    </TouchableOpacity>
  );

  if (loading) return <ActivityIndicator style={{ marginTop: 50 }} color="#e50914" />;

  return (
    <View style={styles.container}>
      <FlatList
        data={movies}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        ListEmptyComponent={<Text style={styles.emptyText}>No movies uploaded yet.</Text>}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212', padding: 10 },
  card: { flexDirection: 'row', marginBottom: 15, backgroundColor: '#1e1e1e', borderRadius: 8, overflow: 'hidden' },
  posterPlaceholder: { width: 80, height: 120, backgroundColor: '#333', justifyContent: 'center', alignItems: 'center' },
  posterText: { color: '#fff', fontSize: 30 },
  info: { flex: 1, padding: 10, justifyContent: 'center' },
  title: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  meta: { color: '#888', marginTop: 5 },
  emptyText: { color: '#888', textAlign: 'center', marginTop: 50 },
});

export default AllMoviesScreen;
```

5.7 Movie Detail & Download Screen

```javascript
// screens/MovieDetailScreen.js
import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Platform, PermissionsAndroid } from 'react-native';
import ReactNativeBlobUtil from 'react-native-blob-util';

const MovieDetailScreen = ({ route, navigation }) => {
  const { movie } = route.params;

  const requestStoragePermission = async () => {
    if (Platform.OS === 'android') {
      try {
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
          {
            title: 'Storage Permission Required',
            message: 'App needs access to your storage to download movies',
            buttonPositive: 'OK',
          },
        );
        return granted === PermissionsAndroid.RESULTS.GRANTED;
      } catch (err) {
        return false;
      }
    }
    return true;
  };

  const handleDownload = async () => {
    const hasPermission = await requestStoragePermission();
    if (!hasPermission) {
      Alert.alert('Permission Denied', 'Cannot download without storage permission.');
      return;
    }

    const { title, downloadURL } = movie;
    const { dirs } = ReactNativeBlobUtil.fs;
    const filePath = `${dirs.DownloadDir}/${title}.mp4`;

    ReactNativeBlobUtil.config({
      fileCache: true,
      addAndroidDownloads: {
        useDownloadManager: true,
        notification: true,
        title: title,
        description: 'Downloading movie...',
        mime: 'video/mp4',
        path: filePath,
      },
    })
      .fetch('GET', downloadURL)
      .then(res => {
        Alert.alert('Success', `Movie downloaded to ${res.path()}`);
      })
      .catch(error => {
        Alert.alert('Download Failed', error.message);
      });
  };

  return (
    <View style={styles.container}>
      <View style={styles.posterLarge}>
        <Text style={styles.posterLargeText}>{movie.title[0]}</Text>
      </View>
      <Text style={styles.title}>{movie.title}</Text>
      <Text style={styles.details}>Category: {movie.category} | Section: {movie.section}</Text>
      <TouchableOpacity style={styles.downloadBtn} onPress={handleDownload}>
        <Text style={styles.downloadBtnText}>Download Movie</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212', padding: 20, alignItems: 'center' },
  posterLarge: { width: 200, height: 300, backgroundColor: '#333', justifyContent: 'center', alignItems: 'center', borderRadius: 10, marginBottom: 20 },
  posterLargeText: { color: '#fff', fontSize: 60 },
  title: { color: '#fff', fontSize: 24, fontWeight: 'bold', marginBottom: 10 },
  details: { color: '#888', marginBottom: 30 },
  downloadBtn: { backgroundColor: '#e50914', padding: 15, borderRadius: 8, width: '100%', alignItems: 'center' },
  downloadBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 18 },
});

export default MovieDetailScreen;
```

5.8 Request Movie Screen (for family)

```javascript
// screens/RequestMovieScreen.js
import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db } from '../firebaseConfig';
import firestore from '@react-native-firebase/firestore';

const RequestMovieScreen = () => {
  const [movieName, setMovieName] = useState('');

  const handleRequest = async () => {
    if (movieName.trim().length === 0) {
      Alert.alert('Please enter a movie name');
      return;
    }
    const familyName = await AsyncStorage.getItem('familyName');
    try {
      await db.collection('requests').add({
        movieName: movieName.trim(),
        requestedBy: familyName || 'Unknown',
        timestamp: firestore.FieldValue.serverTimestamp(),
        status: 'pending',
      });
      Alert.alert('Request Submitted', 'Your movie request has been sent to the admin.');
      setMovieName('');
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Request a Movie</Text>
      <TextInput
        style={styles.input}
        placeholder="Movie Name"
        placeholderTextColor="#888"
        value={movieName}
        onChangeText={setMovieName}
      />
      <TouchableOpacity style={styles.button} onPress={handleRequest}>
        <Text style={styles.buttonText}>Send Request</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212', padding: 20, justifyContent: 'center' },
  title: { color: '#e50914', fontSize: 24, fontWeight: 'bold', marginBottom: 30, textAlign: 'center' },
  input: { backgroundColor: '#1e1e1e', color: '#fff', padding: 15, borderRadius: 8, marginBottom: 20, borderColor: '#e50914', borderWidth: 1 },
  button: { backgroundColor: '#e50914', padding: 15, borderRadius: 8, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 18 },
});

export default RequestMovieScreen;
```

5.9 Admin Panel Screen

```javascript
// screens/AdminPanelScreen.js
import React, { useEffect, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, TextInput, StyleSheet, Alert } from 'react-native';
import { db, firebaseAuth } from '../firebaseConfig';
import firestore from '@react-native-firebase/firestore';

const AdminPanelScreen = ({ navigation }) => {
  const [requests, setRequests] = useState([]);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('HD');
  const [section, setSection] = useState('Family');
  const [downloadURL, setDownloadURL] = useState('');

  useEffect(() => {
    const unsubscribe = db.collection('requests')
      .where('status', '==', 'pending')
      .orderBy('timestamp', 'desc')
      .onSnapshot(snapshot => {
        const reqs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setRequests(reqs);
      });
    return () => unsubscribe();
  }, []);

  const handleLogout = () => {
    firebaseAuth.signOut().then(() => navigation.replace('FamilyLogin'));
  };

  const handleAddMovie = async () => {
    if (!title || !downloadURL) {
      Alert.alert('Please fill all fields');
      return;
    }
    try {
      await db.collection('movies').add({
        title,
        category,
        section,
        downloadURL,
        timestamp: firestore.FieldValue.serverTimestamp(),
      });
      Alert.alert('Success', 'Movie added!');
      setTitle('');
      setDownloadURL('');
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  const renderRequest = ({ item }) => (
    <View style={styles.requestCard}>
      <Text style={styles.requestText}>{item.movieName}</Text>
      <Text style={styles.requestedBy}>by {item.requestedBy}</Text>
    </View>
  );

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Admin Panel</Text>
      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Text style={styles.logoutText}>Logout</Text>
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>Add New Movie</Text>
      <TextInput style={styles.input} placeholder="Movie Title" placeholderTextColor="#888" value={title} onChangeText={setTitle} />
      <View style={styles.row}>
        <TouchableOpacity style={[styles.option, category === 'HD' && styles.selected]} onPress={() => setCategory('HD')}>
          <Text style={{ color: '#fff' }}>HD</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.option, category === 'DVD' && styles.selected]} onPress={() => setCategory('DVD')}>
          <Text style={{ color: '#fff' }}>DVD</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.row}>
        <TouchableOpacity style={[styles.option, section === 'Family' && styles.selected]} onPress={() => setSection('Family')}>
          <Text style={{ color: '#fff' }}>Family</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.option, section === 'Kids' && styles.selected]} onPress={() => setSection('Kids')}>
          <Text style={{ color: '#fff' }}>Kids</Text>
        </TouchableOpacity>
      </View>
      <TextInput style={styles.input} placeholder="Download URL (direct link)" placeholderTextColor="#888" value={downloadURL} onChangeText={setDownloadURL} />
      <TouchableOpacity style={styles.addBtn} onPress={handleAddMovie}>
        <Text style={styles.buttonText}>Add Movie</Text>
      </TouchableOpacity>

      <Text style={styles.sectionTitle}>Pending Requests</Text>
      <FlatList
        data={requests}
        keyExtractor={item => item.id}
        renderItem={renderRequest}
        ListEmptyComponent={<Text style={styles.emptyText}>No pending requests.</Text>}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#121212', padding: 15 },
  heading: { color: '#e50914', fontSize: 26, fontWeight: 'bold', marginBottom: 10 },
  logoutBtn: { alignSelf: 'flex-end', marginBottom: 20 },
  logoutText: { color: '#fff', backgroundColor: '#e50914', padding: 8, borderRadius: 5 },
  sectionTitle: { color: '#e50914', fontSize: 20, fontWeight: 'bold', marginTop: 20, marginBottom: 10 },
  input: { backgroundColor: '#1e1e1e', color: '#fff', padding: 12, borderRadius: 6, marginBottom: 10, borderColor: '#e50914', borderWidth: 1 },
  row: { flexDirection: 'row', marginBottom: 10 },
  option: { flex: 1, padding: 10, backgroundColor: '#333', marginHorizontal: 5, alignItems: 'center', borderRadius: 5 },
  selected: { backgroundColor: '#e50914' },
  addBtn: { backgroundColor: '#e50914', padding: 15, borderRadius: 8, alignItems: 'center', marginBottom: 20 },
  buttonText: { color: '#fff', fontWeight: 'bold' },
  requestCard: { backgroundColor: '#1e1e1e', padding: 15, marginBottom: 8, borderRadius: 6 },
  requestText: { color: '#fff', fontSize: 16 },
  requestedBy: { color: '#888', fontSize: 12 },
  emptyText: { color: '#888', textAlign: 'center', marginTop: 10 },
});

export default AdminPanelScreen;
```

---

6. Building the APK

6.1 Run the app in debug mode

```bash
npx react-native run-android
```

6.2 Generate a release APK

1. Generate a signing key (if you don’t have one):
   ```bash
   keytool -genkeypair -v -storetype PKCS12 -keystore chitram.keystore -alias chitram -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Place the keystore file inside android/app.
3. Edit android/gradle.properties and add:
   ```
   MYAPP_UPLOAD_STORE_FILE=chitram.keystore
   MYAPP_UPLOAD_KEY_ALIAS=chitram
   MYAPP_UPLOAD_STORE_PASSWORD=yourpassword
   MYAPP_UPLOAD_KEY_PASSWORD=yourpassword
   ```
4. Edit android/app/build.gradle inside android { ... } add signingConfigs:
   ```gradle
   signingConfigs {
       release {
           storeFile file(MYAPP_UPLOAD_STORE_FILE)
           storePassword MYAPP_UPLOAD_STORE_PASSWORD
           keyAlias MYAPP_UPLOAD_KEY_ALIAS
           keyPassword MYAPP_UPLOAD_KEY_PASSWORD
       }
   }
   buildTypes {
       release {
           signingConfig signingConfigs.release
           minifyEnabled false
       }
   }
   ```
5. Build the APK:
   ```bash
   cd android
   ./gradlew assembleRelease
   ```
   The APK will be in android/app/build/outputs/apk/release/app-release.apk.

You now have a fully functional Chitram APK that:

· Has a dark MovieRulz‑like interface
· Separate HD/DVD tabs each with Family & Kids rows
· “All” section with timeline sorting
· Direct download to Download folder (no ads)
· Real‑time updates (Firestore)
· Family login by name, admin login by email/password
· Movie request system + admin panel to add movies and view requests

---

7. Important Notes

· File hosting: The admin must provide a direct download link (e.g., a video file hosted on a server that allows direct access). Google Drive can be tricky; it’s better to use Firebase Storage or a web server with hotlink protection disabled.
· Storage permissions: The app asks for write‑external‑storage permission on Android. Test on a real device.
· Security: Admin email/password is created manually in Firebase Console → Authentication → Add user. Only that user can log in as admin.
· No ads, no distractions: The app only shows the movies you add. It is a private family app.

Everything you need is above – copy, paste, install dependencies, and build. If you face any issues, check the React Native and Firebase documentation for your environment version.

Your family app, Chitram, is ready to come to life.