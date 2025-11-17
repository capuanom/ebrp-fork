import '@testing-library/jest-dom';

// Mock window.URL.createObjectURL for tests
global.URL.createObjectURL = jest.fn(() => 'mock-url');
