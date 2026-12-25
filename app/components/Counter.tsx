"use client";

import { useState } from "react";

/**
 * Counter Komponente — Einfacher Zähler mit Erhöhen/Verringern/Reset-Buttons
 */
export default function Counter() {
  const [count, setCount] = useState(0);

  return (
    <div className="bg-white rounded-lg shadow-sm p-6">
      <div className="text-center">
        <p className="text-lg mb-4">
          Zähler:{" "}
          <span className="inline-block bg-blue-500 text-white px-4 py-2 rounded-lg text-2xl font-semibold">
            {count}
          </span>
        </p>
        <div className="flex flex-col sm:flex-row gap-2 justify-center">
          <button
            className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors"
            onClick={() => setCount(count + 1)}
          >
            + Erhöhen
          </button>
          <button
            className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors"
            onClick={() => setCount(count - 1)}
          >
            - Verringern
          </button>
          <button
            className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
            onClick={() => setCount(0)}
          >
            ↻ Reset
          </button>
        </div>
      </div>
    </div>
  );
}