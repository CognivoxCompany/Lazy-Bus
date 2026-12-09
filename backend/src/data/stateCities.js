/**
 * Main bus cities of each state / UT (lower case), so a customer whose saved address
 * is only "Phagwara, Punjab" still gets routes from Punjab cities as recommendations.
 */
module.exports = {
  punjab: ['amritsar', 'jalandhar', 'ludhiana', 'patiala', 'bathinda', 'mohali', 'phagwara', 'pathankot', 'hoshiarpur', 'kapurthala', 'moga', 'firozpur', 'sangrur', 'barnala', 'rajpura', 'khanna', 'batala', 'gurdaspur', 'ropar', 'nawanshahr'],
  haryana: ['karnal', 'panipat', 'ambala', 'kurukshetra', 'sonipat', 'rohtak', 'hisar', 'gurugram', 'gurgaon', 'faridabad', 'yamunanagar', 'panchkula', 'sirsa', 'jind', 'kaithal', 'bhiwani', 'rewari'],
  delhi: ['delhi', 'new delhi'],
  chandigarh: ['chandigarh'],
  'himachal pradesh': ['shimla', 'manali', 'dharamshala', 'kullu', 'mandi', 'solan', 'kangra', 'chamba', 'dalhousie', 'una', 'hamirpur', 'bilaspur'],
  'jammu and kashmir': ['jammu', 'katra', 'srinagar', 'udhampur', 'anantnag', 'kathua'],
  ladakh: ['leh', 'kargil'],
  uttarakhand: ['dehradun', 'haridwar', 'rishikesh', 'nainital', 'haldwani', 'mussoorie', 'roorkee', 'rudrapur', 'almora'],
  'uttar pradesh': ['lucknow', 'kanpur', 'agra', 'varanasi', 'prayagraj', 'allahabad', 'noida', 'ghaziabad', 'meerut', 'mathura', 'aligarh', 'bareilly', 'gorakhpur', 'moradabad', 'saharanpur', 'ayodhya', 'jhansi'],
  rajasthan: ['jaipur', 'jodhpur', 'udaipur', 'ajmer', 'kota', 'bikaner', 'jaisalmer', 'pushkar', 'alwar', 'sikar', 'mount abu'],
  bihar: ['patna', 'gaya', 'muzaffarpur', 'bhagalpur', 'darbhanga', 'purnia'],
  jharkhand: ['ranchi', 'jamshedpur', 'dhanbad', 'bokaro', 'deoghar'],
  'madhya pradesh': ['bhopal', 'indore', 'gwalior', 'jabalpur', 'ujjain'],
  gujarat: ['ahmedabad', 'surat', 'vadodara', 'rajkot', 'gandhinagar'],
  maharashtra: ['mumbai', 'pune', 'nagpur', 'nashik', 'aurangabad', 'kolhapur'],
  'west bengal': ['kolkata', 'siliguri', 'durgapur', 'asansol'],
  karnataka: ['bengaluru', 'bangalore', 'mysuru', 'mysore', 'mangaluru', 'hubli'],
  'tamil nadu': ['chennai', 'coimbatore', 'madurai', 'trichy', 'salem'],
  kerala: ['kochi', 'thiruvananthapuram', 'kozhikode', 'thrissur'],
  telangana: ['hyderabad', 'warangal'],
  'andhra pradesh': ['visakhapatnam', 'vijayawada', 'tirupati', 'guntur'],
  odisha: ['bhubaneswar', 'cuttack', 'puri'],
  goa: ['panaji', 'margao'],
};
