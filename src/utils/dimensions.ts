import { Dimensions } from 'react-native';

const { width, height } = Dimensions.get('window');

export const SCREEN_WIDTH = width;
export const SCREEN_HEIGHT = height;

export const BUBBLE_SIZE = 64;
export const EDGE_MARGIN = 12;
export const SNAP_THRESHOLD = 80;
