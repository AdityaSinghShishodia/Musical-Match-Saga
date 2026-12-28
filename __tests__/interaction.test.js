// interaction.test.js - Unit tests for interaction.js
// Add your tests here

import { handleDragStart, handleDrop, handleTouchStart, handleTouchEnd, handleCellActivate } from '../src/interaction.js';
import { gameState, setDraggedCell, setTouchStartCell, setTouchStartX, setTouchStartY, setSelectedCell } from '../src/gameState.js';


beforeEach(() => {
  // Reset gameState and related variables before each test
  gameState.isResolving = false;
  setDraggedCell(null);
  setTouchStartCell(null);
  setTouchStartX(null);
  setTouchStartY(null);
  setSelectedCell(null);
});

describe('handleDragStart', () => {
  test('sets dragged cell when not resolving', () => {
    const cell = document.createElement('div');
    cell.classList.add('cell');
    const event = { target: cell, preventDefault: jest.fn() };

    handleDragStart(event, gameState, setDraggedCell);
    expect(gameState.draggedCell).toBe(cell);
    expect(event.preventDefault).not.toHaveBeenCalled();
  });

  test('sets drag data so Firefox starts the drag', () => {
    const cell = document.createElement('div');
    cell.classList.add('cell');
    const dataTransfer = { setData: jest.fn(), effectAllowed: '' };
    const event = { target: cell, preventDefault: jest.fn(), dataTransfer };

    handleDragStart(event, gameState, setDraggedCell);
    expect(dataTransfer.setData).toHaveBeenCalledWith('text/plain', '');
    expect(dataTransfer.effectAllowed).toBe('move');
  });

  test('prevents default when resolving', () => {
    gameState.isResolving = true;
    const cell = document.createElement('div');
    cell.classList.add('cell');
    const event = { target: cell, preventDefault: jest.fn() };

    handleDragStart(event, gameState, setDraggedCell);
    expect(gameState.draggedCell).toBeNull();
    expect(event.preventDefault).toHaveBeenCalled();
  });

  test('does nothing when not a cell', () => {
    const nonCell = document.createElement('div');
    const event = { target: nonCell, preventDefault: jest.fn() };

    handleDragStart(event, gameState, setDraggedCell);
    expect(gameState.draggedCell).toBeNull();
    expect(event.preventDefault).not.toHaveBeenCalled();
  });
});

describe('handleDrop', () => {
  test('tries swap when cells are adjacent', async () => {
    const draggedCell = document.createElement('div');
    draggedCell.classList.add('cell');
    const targetCell = document.createElement('div');
    targetCell.classList.add('cell');
    const event = { target: targetCell, preventDefault: jest.fn() };
    setDraggedCell(draggedCell);

    const areAdjacent = jest.fn().mockReturnValue(true);
    const trySwap = jest.fn().mockResolvedValue();

    await handleDrop(event, gameState, draggedCell, setDraggedCell, areAdjacent, trySwap);
    expect(areAdjacent).toHaveBeenCalledWith(draggedCell, targetCell);
    expect(trySwap).toHaveBeenCalledWith(draggedCell, targetCell);
    expect(gameState.draggedCell).toBeNull();
  });

  test('does not try swap when cells are not adjacent', async () => {
    const draggedCell = document.createElement('div');
    draggedCell.classList.add('cell');
    const targetCell = document.createElement('div');
    targetCell.classList.add('cell');
    const event = { target: targetCell, preventDefault: jest.fn() };
    setDraggedCell(draggedCell);

    const areAdjacent = jest.fn().mockReturnValue(false);
    const trySwap = jest.fn().mockResolvedValue();

    await handleDrop(event, gameState, draggedCell, setDraggedCell, areAdjacent, trySwap);
    expect(areAdjacent).toHaveBeenCalledWith(draggedCell, targetCell);
    expect(trySwap).not.toHaveBeenCalled();
    expect(gameState.draggedCell).toBeNull();
  });

  test('does nothing when not a cell', async () => {
    const draggedCell = document.createElement('div');
    draggedCell.classList.add('cell');
    const nonCell = document.createElement('div');
    const event = { target: nonCell, preventDefault: jest.fn() };
    setDraggedCell(draggedCell);

    const areAdjacent = jest.fn();
    const trySwap = jest.fn();

    await handleDrop(event, gameState, draggedCell, setDraggedCell, areAdjacent, trySwap);
    expect(areAdjacent).not.toHaveBeenCalled();
    expect(trySwap).not.toHaveBeenCalled();
    expect(gameState.draggedCell).toBeNull();
  });

  test('does not call trySwap if cells are not adjacent', async () => {
    const draggedCell = document.createElement('div');
    draggedCell.classList.add('cell');
    const targetCell = document.createElement('div');
    targetCell.classList.add('cell');
    const event = { target: targetCell, preventDefault: jest.fn() };
    setDraggedCell(draggedCell);

    const areAdjacent = jest.fn().mockReturnValue(false);
    const trySwap = jest.fn();

    await handleDrop(event, gameState, draggedCell, setDraggedCell, areAdjacent, trySwap);
    expect(areAdjacent).toHaveBeenCalledWith(draggedCell, targetCell);
    expect(trySwap).not.toHaveBeenCalled();
    expect(gameState.draggedCell).toBeNull();
  });

  test('Nothing happens if draggedCell is null', async () => {
    const event = { target: document.createElement('div'), preventDefault: jest.fn() };
    setDraggedCell(null);

    const areAdjacent = jest.fn();
    const trySwap = jest.fn();

    await handleDrop(event, gameState, null, setDraggedCell, areAdjacent, trySwap);
    expect(areAdjacent).not.toHaveBeenCalled();
    expect(trySwap).not.toHaveBeenCalled();
  });

  test('nothing happens if gameState.isResolvingis true', async () => {     
    const draggedCell = document.createElement('div');
    draggedCell.classList.add('cell');
    const targetCell = document.createElement('div');
    targetCell.classList.add('cell');
    const event = { target: targetCell, preventDefault: jest.fn() };
    setDraggedCell(draggedCell);
    gameState.isResolving = true;

    const areAdjacent = jest.fn();
    const trySwap = jest.fn();

    await handleDrop(event, gameState, draggedCell, setDraggedCell, areAdjacent, trySwap);
    expect(areAdjacent).not.toHaveBeenCalled();
    expect(trySwap).not.toHaveBeenCalled();
  });
});

describe('handleTouchStart', () => {
  test('sets touch start cell and coordinates', () => {
    const cell = document.createElement('div');
    cell.classList.add('cell');
    const touch = { clientX: 100, clientY: 200 };
    const event = { touches: [touch] };
    document.elementFromPoint = jest.fn().mockReturnValue(cell);

    handleTouchStart(event, gameState, setTouchStartCell, setTouchStartX, setTouchStartY);
    expect(gameState.touchStartCell).toBe(cell);
    expect(gameState.touchStartX).toBe(100);
    expect(gameState.touchStartY).toBe(200);
  });

  test('does nothing when not a cell or a cell is not found', () => {
    const touch = { clientX: 100, clientY: 200 };
    const event = { touches: [touch] };
    document.elementFromPoint = jest.fn().mockReturnValue(null);

    handleTouchStart(event, gameState, setTouchStartCell, setTouchStartX, setTouchStartY);
    expect(gameState.touchStartCell).toBeNull();
    expect(gameState.touchStartX).toBeNull();
    expect(gameState.touchStartY).toBeNull();
  });

  test('nothing happens if gameState.isResolving is true', () => {
    gameState.isResolving = true;
    const touch = { clientX: 100, clientY: 200 };
    const event = { touches: [touch] };
    document.elementFromPoint = jest.fn().mockReturnValue(null);

    handleTouchStart(event, gameState, setTouchStartCell, setTouchStartX, setTouchStartY);
    expect(gameState.touchStartCell).toBeNull();
    expect(gameState.touchStartX).toBeNull();
    expect(gameState.touchStartY).toBeNull();
  });

  test('ignores a second finger and clears the first finger', () => {
    const cell = document.createElement('div');
    cell.classList.add('cell');
    document.elementFromPoint = jest.fn().mockReturnValue(cell);

    handleTouchStart({ touches: [{ clientX: 100, clientY: 200 }] }, gameState, setTouchStartCell, setTouchStartX, setTouchStartY);
    expect(gameState.touchStartCell).toBe(cell);
    document.elementFromPoint.mockClear();

    handleTouchStart(
      { touches: [{ clientX: 100, clientY: 200 }, { clientX: 180, clientY: 260 }] },
      gameState,
      setTouchStartCell,
      setTouchStartX,
      setTouchStartY
    );
    expect(gameState.touchStartCell).toBeNull();
    expect(document.elementFromPoint).not.toHaveBeenCalled();
  });

  test('clears the first finger when the board is locked', () => {
    const cell = document.createElement('div');
    cell.classList.add('cell');
    document.elementFromPoint = jest.fn().mockReturnValue(cell);

    handleTouchStart({ touches: [{ clientX: 100, clientY: 200 }] }, gameState, setTouchStartCell, setTouchStartX, setTouchStartY);
    expect(gameState.touchStartCell).toBe(cell);

    gameState.isResolving = true;
    handleTouchStart(
      { touches: [{ clientX: 100, clientY: 200 }, { clientX: 180, clientY: 260 }] },
      gameState,
      setTouchStartCell,
      setTouchStartX,
      setTouchStartY
    );
    expect(gameState.touchStartCell).toBeNull();
  });
});

describe('handleTouchEnd', () => {
  function buildBoard(size = 3) {
    const gameBoard = document.createElement('div');
    for (let i = 0; i < size * size; i++) {
      const cell = document.createElement('div');
      cell.classList.add('cell');
      cell.textContent = String(i);
      gameBoard.appendChild(cell);
    }
    return gameBoard;
  }

  // Swipes from one tile of a 3 x 3 board (0-2 is the top row) and returns the tile it swapped with, or null.
  async function swipe(from, deltaX, deltaY) {
    const board = buildBoard(3);
    const cells = Array.from(board.querySelectorAll('.cell'));
    const trySwap = jest.fn().mockResolvedValue();
    const event = {
      changedTouches: [{ clientX: 100 + deltaX, clientY: 100 + deltaY }],
      preventDefault: jest.fn(),
    };

    await handleTouchEnd(event, gameState, cells[from], 100, 100, setTouchStartCell, 3, board, trySwap);

    if (trySwap.mock.calls.length === 0) {return null;}
    expect(trySwap).toHaveBeenCalledTimes(1);
    expect(trySwap.mock.calls[0][0]).toBe(cells[from]);
    return cells.indexOf(trySwap.mock.calls[0][1]);
  }

  test.each([
    ['right', 1, 0, 5],
    ['left', -1, 0, 3],
    ['down', 0, 1, 7],
    ['up', 0, -1, 1],
  ])('swiping %s needs at least 20px', async (_direction, x, y, neighbour) => {
    expect(await swipe(4, x * 19, y * 19)).toBeNull();
    expect(await swipe(4, x * 20, y * 20)).toBe(neighbour);
  });

  // The middle of each edge: past the left and right edge there is a tile of another row to pick by mistake.
  test.each([
    ['right', 5, 50, 0],
    ['left', 3, -50, 0],
    ['bottom', 7, 0, 50],
    ['top', 1, 0, -50],
  ])('does not swap when a swipe would cross the %s edge', async (_edge, from, deltaX, deltaY) => {
    expect(await swipe(from, deltaX, deltaY)).toBeNull();
    // The same swipe from the middle of the board does swap.
    expect(await swipe(4, deltaX, deltaY)).toBe(from);
  });

  test('swipes right to adjacent target and prevents synthetic click', async () => {
    const board = buildBoard(3);
    const cells = Array.from(board.querySelectorAll('.cell'));
    const sourceCell = cells[0];
    const trySwap = jest.fn().mockResolvedValue();
    const event = {
      changedTouches: [{ clientX: 200, clientY: 100 }],
      preventDefault: jest.fn(),
    };

    await handleTouchEnd(event, gameState, sourceCell, 100, 100, setTouchStartCell, 3, board, trySwap);

    expect(trySwap).toHaveBeenCalledWith(sourceCell, cells[1]);
    expect(event.preventDefault).toHaveBeenCalled();
    expect(gameState.touchStartCell).toBeNull();
  });

  test('swipes down to adjacent target', async () => {
    const board = buildBoard(3);
    const cells = Array.from(board.querySelectorAll('.cell'));
    const sourceCell = cells[1];
    const trySwap = jest.fn().mockResolvedValue();
    const event = {
      changedTouches: [{ clientX: 100, clientY: 250 }],
      preventDefault: jest.fn(),
    };

    await handleTouchEnd(event, gameState, sourceCell, 100, 100, setTouchStartCell, 3, board, trySwap);

    expect(trySwap).toHaveBeenCalledWith(sourceCell, cells[4]);
  });

  test('returns early when source cell is not present in board', async () => {
    const board = buildBoard(3);
    const detachedCell = document.createElement('div');
    detachedCell.classList.add('cell');
    const trySwap = jest.fn();
    const event = {
      changedTouches: [{ clientX: 200, clientY: 100 }],
      preventDefault: jest.fn(),
    };

    await handleTouchEnd(event, gameState, detachedCell, 100, 100, setTouchStartCell, 3, board, trySwap);

    expect(trySwap).not.toHaveBeenCalled();
    expect(event.preventDefault).not.toHaveBeenCalled();
  });

  test('returns early when resolving or without a starting cell', async () => {
    const board = buildBoard(3);
    const event = {
      changedTouches: [{ clientX: 200, clientY: 100 }],
      preventDefault: jest.fn(),
    };
    const trySwap = jest.fn();

    gameState.isResolving = true;
    await handleTouchEnd(event, gameState, board.querySelector('.cell'), 100, 100, setTouchStartCell, 3, board, trySwap);
    expect(trySwap).not.toHaveBeenCalled();

    gameState.isResolving = false;
    await handleTouchEnd(event, gameState, null, 100, 100, setTouchStartCell, 3, board, trySwap);
    expect(trySwap).not.toHaveBeenCalled();
  });

  test('ignores a pinch on the board when both fingers lift and allows a later swipe', async () => {
    const board = buildBoard(3);
    const cells = Array.from(board.querySelectorAll('.cell'));
    const trySwap = jest.fn().mockResolvedValue();
    document.elementFromPoint = jest.fn().mockReturnValue(cells[0]);

    handleTouchStart({ touches: [{ clientX: 100, clientY: 100 }] }, gameState, setTouchStartCell, setTouchStartX, setTouchStartY);
    handleTouchStart(
      { touches: [{ clientX: 100, clientY: 100 }, { clientX: 180, clientY: 180 }] },
      gameState,
      setTouchStartCell,
      setTouchStartX,
      setTouchStartY
    );

    const firstLift = {
      touches: [{ clientX: 180, clientY: 180 }],
      changedTouches: [{ clientX: 200, clientY: 100 }],
      preventDefault: jest.fn(),
    };
    await handleTouchEnd(firstLift, gameState, gameState.touchStartCell, gameState.touchStartX, gameState.touchStartY, setTouchStartCell, 3, board, trySwap);

    const secondLift = {
      touches: [],
      changedTouches: [{ clientX: 260, clientY: 180 }],
      preventDefault: jest.fn(),
    };
    await handleTouchEnd(secondLift, gameState, gameState.touchStartCell, gameState.touchStartX, gameState.touchStartY, setTouchStartCell, 3, board, trySwap);

    expect(trySwap).not.toHaveBeenCalled();
    expect(firstLift.preventDefault).not.toHaveBeenCalled();
    expect(secondLift.preventDefault).not.toHaveBeenCalled();
    expect(gameState.touchStartCell).toBeNull();

    handleTouchStart({ touches: [{ clientX: 100, clientY: 100 }] }, gameState, setTouchStartCell, setTouchStartX, setTouchStartY);
    const swipeEvent = {
      touches: [],
      changedTouches: [{ clientX: 200, clientY: 100 }],
      preventDefault: jest.fn(),
    };
    await handleTouchEnd(swipeEvent, gameState, gameState.touchStartCell, gameState.touchStartX, gameState.touchStartY, setTouchStartCell, 3, board, trySwap);

    expect(trySwap).toHaveBeenCalledTimes(1);
    expect(trySwap).toHaveBeenCalledWith(cells[0], cells[1]);
  });
});

describe('handleCellActivate', () => {
  test('selects a cell when nothing is selected', async () => {
    const cell = document.createElement('div');
    cell.classList.add('cell');
    const event = { currentTarget: cell };

    await handleCellActivate(event, gameState, setSelectedCell, jest.fn(), jest.fn());

    expect(cell.classList.contains('selected')).toBe(true);
    expect(gameState.selectedCell).toBe(cell);
  });

  test('deselects a cell when tapped again', async () => {
    const cell = document.createElement('div');
    cell.classList.add('cell');
    const event = { currentTarget: cell };

    await handleCellActivate(event, gameState, setSelectedCell, jest.fn(), jest.fn());
    await handleCellActivate(event, gameState, setSelectedCell, jest.fn(), jest.fn());

    expect(cell.classList.contains('selected')).toBe(false);
    expect(gameState.selectedCell).toBeNull();
  });

  test('swaps with the selected cell when the new cell is adjacent', async () => {
    const first = document.createElement('div');
    first.classList.add('cell');
    const second = document.createElement('div');
    second.classList.add('cell');
    const areAdjacent = jest.fn().mockReturnValue(true);
    const trySwap = jest.fn().mockResolvedValue();

    await handleCellActivate({ currentTarget: first }, gameState, setSelectedCell, areAdjacent, trySwap);
    await handleCellActivate({ currentTarget: second }, gameState, setSelectedCell, areAdjacent, trySwap);

    expect(areAdjacent).toHaveBeenCalledWith(first, second);
    expect(trySwap).toHaveBeenCalledWith(first, second);
    expect(first.classList.contains('selected')).toBe(false);
    expect(gameState.selectedCell).toBeNull();
  });

  test('moves selection to the new cell when it is not adjacent', async () => {
    const first = document.createElement('div');
    first.classList.add('cell');
    const second = document.createElement('div');
    second.classList.add('cell');
    const areAdjacent = jest.fn().mockReturnValue(false);
    const trySwap = jest.fn();

    await handleCellActivate({ currentTarget: first }, gameState, setSelectedCell, areAdjacent, trySwap);
    await handleCellActivate({ currentTarget: second }, gameState, setSelectedCell, areAdjacent, trySwap);

    expect(trySwap).not.toHaveBeenCalled();
    expect(first.classList.contains('selected')).toBe(false);
    expect(second.classList.contains('selected')).toBe(true);
    expect(gameState.selectedCell).toBe(second);
  });

  test('sets aria-pressed on the selected cell', async () => {
    const cell = document.createElement('div');
    cell.classList.add('cell');

    await handleCellActivate({ currentTarget: cell }, gameState, setSelectedCell, jest.fn(), jest.fn());

    expect(cell.getAttribute('aria-pressed')).toBe('true');
  });

  test('removes aria-pressed when the cell is deselected', async () => {
    const cell = document.createElement('div');
    cell.classList.add('cell');
    const event = { currentTarget: cell };

    await handleCellActivate(event, gameState, setSelectedCell, jest.fn(), jest.fn());
    await handleCellActivate(event, gameState, setSelectedCell, jest.fn(), jest.fn());

    expect(cell.hasAttribute('aria-pressed')).toBe(false);
  });

  test('removes aria-pressed after a swap', async () => {
    const first = document.createElement('div');
    first.classList.add('cell');
    const second = document.createElement('div');
    second.classList.add('cell');
    const areAdjacent = jest.fn().mockReturnValue(true);
    const trySwap = jest.fn().mockResolvedValue();

    await handleCellActivate({ currentTarget: first }, gameState, setSelectedCell, areAdjacent, trySwap);
    await handleCellActivate({ currentTarget: second }, gameState, setSelectedCell, areAdjacent, trySwap);

    expect(first.hasAttribute('aria-pressed')).toBe(false);
    expect(second.hasAttribute('aria-pressed')).toBe(false);
  });

  test('moves aria-pressed to the new cell when the selection moves', async () => {
    const first = document.createElement('div');
    first.classList.add('cell');
    const second = document.createElement('div');
    second.classList.add('cell');
    const areAdjacent = jest.fn().mockReturnValue(false);

    await handleCellActivate({ currentTarget: first }, gameState, setSelectedCell, areAdjacent, jest.fn());
    await handleCellActivate({ currentTarget: second }, gameState, setSelectedCell, areAdjacent, jest.fn());

    expect(first.hasAttribute('aria-pressed')).toBe(false);
    expect(second.getAttribute('aria-pressed')).toBe('true');
  });

  test('does nothing while a move is resolving', async () => {
    gameState.isResolving = true;
    const cell = document.createElement('div');
    cell.classList.add('cell');

    await handleCellActivate({ currentTarget: cell }, gameState, setSelectedCell, jest.fn(), jest.fn());

    expect(cell.classList.contains('selected')).toBe(false);
    expect(gameState.selectedCell).toBeNull();
  });


  test('does nothing after the level has ended', async () => {
    gameState.levelComplete = true;
    const cell = document.createElement('div');
    cell.classList.add('cell');

    await handleCellActivate({ currentTarget: cell }, gameState, setSelectedCell, jest.fn(), jest.fn());

    expect(cell.classList.contains('selected')).toBe(false);
    expect(gameState.selectedCell).toBeNull();
    gameState.levelComplete = false;
  });
});
