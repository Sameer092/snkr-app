import { useEffect } from 'react';
import { connect } from 'react-redux';
import { connectSocket, disconnectSocket, onOrderUpdate } from '@library/socket';
import { registerForPush, onNotificationOpened } from '@library/push';
import { showToast } from '@store/Common/actions';

const LABELS = {
  confirmed: 'confirmed',
  processing: 'being packed',
  shipped: 'on its way',
  out_for_delivery: 'out for delivery',
  delivered: 'delivered',
  cancelled: 'cancelled',
  refunded: 'refunded',
};

// Mounted once while a user is signed in. Opens the live connection, registers the phone for
// push, and shows a toast when one of the user's orders changes. Renders nothing.
function Realtime({ userId, navigationRef, showToast }) {
  useEffect(() => {
    if (!userId) return undefined;

    connectSocket();
    registerForPush();

    const offOrder = onOrderUpdate((event) => {
      if (event.fromRoom || !event.orderNumber) return;
      const label = LABELS[event.orderStatus] ?? event.orderStatus;
      showToast({ message: `Order #${event.orderNumber} is ${label}`, type: 'info' });
    });

    const offPush = onNotificationOpened((data) => {
      if (data.orderId && navigationRef?.isReady?.()) {
        navigationRef.navigate('OrderDetail', { orderId: data.orderId });
      }
    });

    return () => {
      offOrder();
      offPush();
      disconnectSocket();
    };
  }, [userId]);

  return null;
}

let connectState = (state) => ({
  userId: state.Auth.auth.get('isAuthenticated') ? state.Auth.auth.get('user')?._id : null,
});

let enhancer = connect(connectState, { showToast });

export default enhancer(Realtime);
