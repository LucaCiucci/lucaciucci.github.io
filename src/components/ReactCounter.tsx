import { useState } from 'react';

export default function ReactCounter() {
  const [count, setCount] = useState(0);

  return (
    <div>
      <p>Count: <strong>{count}</strong></p>
      <button type="button" onClick={() => setCount(count - 1)}>−</button>{' '}
      <button type="button" onClick={() => setCount(count + 1)}>+</button>{' '}
      <button type="button" onClick={() => setCount(0)}>Reset</button>
    </div>
  );
}
