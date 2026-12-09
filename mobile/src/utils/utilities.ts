import {
  widthPercentageToDP,
  heightPercentageToDP,
} from 'react-native-responsive-screen';

const wp = (value) => widthPercentageToDP(`${value}%`);
const hp = (value) => heightPercentageToDP(`${value}%`);

const currency = (amount) => {
  const n = Number(amount) || 0;
  return `$${n.toFixed(2)}`;
};

const formatDate = (date) => new Date(date).toLocaleDateString();

const formatTimeAgo = (ts) => {
  const diff = Date.now() - new Date(ts).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(ts).toLocaleDateString();
};

const capitalize = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

export { wp, hp, currency, formatDate, formatTimeAgo, capitalize };
