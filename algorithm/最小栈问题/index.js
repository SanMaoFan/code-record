// 空间换时间
class MinStack {
  _stack = [];
  _minStack = []; // 额外的空间复杂度为 O(n)

  push(val) {
    this._stack.push(val);
    if (
      this._minStack.length === 0 ||
      val <= this._minStack[this._minStack.length - 1]
    ) {
      this._minStack.push(val);
    }
  }

  pop() {
    const val = this._stack.pop();
    if (this._minStack[this._minStack.length - 1] === val) {
      this._minStack.pop();
    }
    return val;
  }

  top() {
    return this._stack[this._stack.length - 1];
  }

  // 获取栈中的最小值，要求时间复杂度为 O(1)
  getMin() {
    return this._minStack[this._minStack.length - 1];
  }
}
