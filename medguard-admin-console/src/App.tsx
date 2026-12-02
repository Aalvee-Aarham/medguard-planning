import { RouterProvider } from 'react-router-dom';
import { router } from './app/routes';
import { StoreProvider } from './state/store';

export function App() {
  return (
    <StoreProvider>
      <RouterProvider router={router} />
    </StoreProvider>
  );
}

export default App;
