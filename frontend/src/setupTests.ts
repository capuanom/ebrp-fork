import '@testing-library/jest-dom';
import { vi } from 'vitest';

// Mock window.URL.createObjectURL for tests
global.URL.createObjectURL = vi.fn(() => 'mock-url');
