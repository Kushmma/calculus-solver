"""
solver.py - All mathematical logic using SymPy.

This module contains all the mathematical operations supported by the application.
It uses SymPy for symbolic mathematics and provides a unified interface for
all calculus operations with step-by-step explanations.

Supported operations:
- Simplify
- Derivative (single and multi-variable)
- Integral (definite and indefinite)
- Limit (single-sided and two-sided)
- Equation solving
- Expand
- Factor
- Series expansion
- Laplace transform
- Inverse Laplace transform
- Fourier transform
- Inverse Fourier transform
- Matrix operations
- Jacobian
- Hessian
- ODE solving
- Partial derivatives
"""

import time
import re
from typing import List, Optional, Tuple, Dict, Any
from sympy import (
    symbols, simplify, diff, integrate, limit, solve, expand, factor,
    series, laplace_transform, inverse_laplace_transform, fourier_transform,
    inverse_fourier_transform, Matrix, hessian, jacobian, dsolve, Function,
    Derivative, Integral, Eq, sympify, SympifyError, latex, sqrt, pi, E, I
)
from sympy.parsing.sympy_parser import parse_expr


class CalculusSolver:
    """
    Main solver class that handles all mathematical operations.
    
    This class provides a clean interface for performing calculus operations
    with SymPy, including step-by-step explanations and proper error handling.
    """
    
    def __init__(self):
        """Initialize the solver with default symbols."""
        self.variables = {}
        self._setup_symbols()
    
    def _setup_symbols(self) -> None:
        """Setup default symbols used across operations."""
        self.x = symbols('x', real=True)
        self.y = symbols('y', real=True)
        self.z = symbols('z', real=True)
        self.t = symbols('t', real=True)
        self.n = symbols('n', integer=True)
        self.k = symbols('k', integer=True)
        self.s = symbols('s', complex=True)
        self.C1 = symbols('C1')
        self.C2 = symbols('C2')
        self.default_vars = {'x': self.x, 'y': self.y, 'z': self.z, 't': self.t}
    
    def _parse_expression(self, expression: str, variable: Optional[str] = None) -> Tuple:
        """
        Parse a string expression into a SymPy expression.
        
        Args:
            expression: String expression to parse
            variable: Optional variable name to use
            
        Returns:
            Tuple of (sympy_expression, variable_symbol)
            
        Raises:
            SympifyError: If the expression cannot be parsed
        """
        try:
            # Parse the expression
            expr = parse_expr(expression, local_dict=self.default_vars)
            
            # Determine the variable
            if variable:
                var = self.default_vars.get(variable)
                if var is None:
                    var = symbols(variable)
            else:
                # Auto-detect variable
                var = next((s for s in expr.free_symbols if str(s) in self.default_vars), self.x)
            
            return expr, var
        except Exception as e:
            raise SympifyError(f"Failed to parse expression: {str(e)}")
    
    def _get_step_explanation(self, operation: str, expr: Any, result: Any, **kwargs) -> List[str]:
        """
        Generate step-by-step explanation for the operation.
        
        Args:
            operation: Type of operation performed
            expr: Original expression
            result: Result after operation
            **kwargs: Additional arguments
            
        Returns:
            List of explanation strings
        """
        steps = []
        
        if operation == "simplify":
            steps = [
                f"Original expression: {latex(expr)}",
                "Apply simplification rules:",
                "• Combine like terms",
                "• Reduce fractions",
                "• Simplify trigonometric expressions" if expr.has('sin') or expr.has('cos') else "",
                f"Simplified result: {latex(result)}"
            ]
        
        elif operation == "derivative":
            var = kwargs.get('var', self.x)
            order = kwargs.get('order', 1)
            steps = [
                f"Original expression: f({var}) = {latex(expr)}",
                f"Differentiate with respect to {var}:",
                "Apply the power rule: d/dx[x^n] = n·x^(n-1)",
                "Apply the chain rule where necessary",
                "Combine terms",
                f"f'({var}) = {latex(result)}"
            ]
            if order > 1:
                steps.insert(3, f"Differentiate {order} times")
                steps[-1] = f"f^{(order)}({var}) = {latex(result)}"
        
        elif operation == "integral":
            var = kwargs.get('var', self.x)
            lower = kwargs.get('lower')
            upper = kwargs.get('upper')
            
            steps = [f"Original expression: {latex(expr)}"]
            
            if lower is not None and upper is not None:
                steps.extend([
                    f"Definite integral from {lower} to {upper} with respect to {var}:",
                    "Find the antiderivative",
                    "Apply the Fundamental Theorem of Calculus",
                    f"Result: {latex(result)}"
                ])
            else:
                steps.extend([
                    f"Indefinite integral with respect to {var}:",
                    "Find the antiderivative by applying integration rules:",
                    "• Power rule for integration",
                    "• Trigonometric identities" if expr.has('sin') or expr.has('cos') else "",
                    "Add the constant of integration",
                    f"∫ {latex(expr)} d{var} = {latex(result)}"
                ])
        
        elif operation == "limit":
            point = kwargs.get('point', '0')
            direction = kwargs.get('direction', 'both')
            dir_text = {
                '+': 'from the right (x → a⁺)',
                '-': 'from the left (x → a⁻)',
                'both': 'from both sides'
            }.get(direction, 'from both sides')
            
            steps = [
                f"Original expression: {latex(expr)}",
                f"Evaluate limit as x → {point} {dir_text}:",
                "Direct substitution to check for indeterminate form",
                "Apply L'Hôpital's rule if necessary (0/0 or ∞/∞)",
                "Simplify the expression",
                f"Limit = {latex(result)}"
            ]
        
        elif operation == "solve":
            steps = [
                f"Equation to solve: {latex(expr)} = 0",
                "Check if equation can be factored",
                "Apply the appropriate solution method",
                f"Solutions: {latex(result)}"
            ]
        
        elif operation == "expand":
            steps = [
                f"Original expression: {latex(expr)}",
                "Expand by distributing multiplication over addition:",
                "• Use FOIL method for binomials",
                "• Apply algebraic identities",
                f"Expanded: {latex(result)}"
            ]
        
        elif operation == "factor":
            steps = [
                f"Original expression: {latex(expr)}",
                "Find common factors in the polynomial:",
                "• Factor out the greatest common factor",
                "• Factor quadratic expressions",
                "• Group terms appropriately",
                f"Factored: {latex(result)}"
            ]
        
        elif operation == "series":
            point = kwargs.get('point', '0')
            order = kwargs.get('order', 6)
            steps = [
                f"Original expression: {latex(expr)}",
                f"Compute Taylor series expansion around x = {point}",
                "Find derivatives at the expansion point",
                "Construct the Taylor series polynomial",
                f"Series expansion (up to order {order}): {latex(result)}"
            ]
        
        elif operation == "laplace":
            var = kwargs.get('var', self.t)
            steps = [
                f"Original function: {latex(expr)}",
                "Apply the Laplace transform:",
                "ℒ{f(t)} = ∫₀^∞ e^(-st) f(t) dt",
                "Use Laplace transform properties",
                f"ℒ{{{latex(expr)}}} = {latex(result)}"
            ]
        
        elif operation == "inverse_laplace":
            steps = [
                f"Original expression: {latex(expr)}",
                "Apply the inverse Laplace transform:",
                "ℒ⁻¹{F(s)} = (1/2πi)∫ f(s)e^(st) ds",
                "Decompose into partial fractions if needed",
                f"ℒ⁻¹{{{latex(expr)}}} = {latex(result)}"
            ]
        
        elif operation == "fourier":
            var = kwargs.get('var', self.t)
            steps = [
                f"Original function: {latex(expr)}",
                "Apply the Fourier transform:",
                "F{ω} = ∫₋∞^∞ f(t)e^(-iωt) dt",
                "Evaluate the integral",
                f"ℱ{{{latex(expr)}}} = {latex(result)}"
            ]
        
        elif operation == "inverse_fourier":
            var = kwargs.get('var', self.t)
            steps = [
                f"Original expression: {latex(expr)}",
                "Apply the inverse Fourier transform:",
                "f(t) = (1/2π)∫₋∞^∞ F(ω)e^(iωt) dω",
                "Evaluate the integral",
                f"ℱ⁻¹{{{latex(expr)}}} = {latex(result)}"
            ]
        
        elif operation == "matrix":
            steps = [
                "Original matrix:",
                str(expr).replace('[', '[').replace(']', ']'),
                "Apply matrix operation",
                f"Result: {str(result)}"
            ]
        
        elif operation == "jacobian":
            steps = [
                "Original functions:",
                str(expr),
                "Compute the Jacobian matrix:",
                "J = ∂(f₁,...,fₙ)/∂(x₁,...,xₘ)",
                "Calculate each partial derivative",
                f"Jacobian: {str(result)}"
            ]
        
        elif operation == "hessian":
            steps = [
                f"Original function: {latex(expr)}",
                "Compute the Hessian matrix:",
                "H = [∂²f/∂x_i∂x_j]",
                "Calculate all second partial derivatives",
                f"Hessian: {str(result)}"
            ]
        
        elif operation == "ode":
            steps = [
                f"Original ODE: {latex(expr)}",
                "Determine the type of ODE",
                "Apply the appropriate solution method",
                "• Check if separable",
                "• Check if linear",
                "• Use integrating factor if needed",
                f"General solution: {latex(result)}"
            ]
        
        elif operation == "partial_derivative":
            var = kwargs.get('var', self.x)
            order = kwargs.get('order', 1)
            steps = [
                f"Original expression: {latex(expr)}",
                f"Take partial derivative with respect to {var}",
                "Treat other variables as constants",
                "Apply differentiation rules",
                f"∂{expr}/∂{var} = {latex(result)}"
            ]
        
        # Filter out empty steps
        steps = [step for step in steps if step]
        
        # Add final confirmation if not already present
        if steps and not steps[-1].startswith('Result') and not steps[-1].startswith('Limit'):
            steps.append(f"✓ Operation completed successfully")
        
        return steps
    
    def simplify_expr(self, expression: str) -> Dict[str, Any]:
        """Simplify a mathematical expression."""
        try:
            start_time = time.time()
            expr, var = self._parse_expression(expression)
            result = simplify(expr)
            exec_time = time.time() - start_time
            
            return {
                'success': True,
                'result': str(result),
                'latex': latex(result),
                'steps': self._get_step_explanation('simplify', expr, result),
                'execution_time': f"{exec_time:.4f}"
            }
        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'execution_time': f"{0:.4f}"
            }
    
    def derivative(self, expression: str, variable: str = 'x', order: int = 1) -> Dict[str, Any]:
        """Compute the derivative of a function."""
        try:
            start_time = time.time()
            expr, var = self._parse_expression(expression, variable)
            
            if order < 1:
                raise ValueError("Order must be at least 1")
            
            result = diff(expr, var, order)
            exec_time = time.time() - start_time
            
            return {
                'success': True,
                'result': str(result),
                'latex': latex(result),
                'steps': self._get_step_explanation(
                    'derivative', expr, result,
                    var=var, order=order
                ),
                'execution_time': f"{exec_time:.4f}"
            }
        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'execution_time': f"{0:.4f}"
            }
    
    def integral(self, expression: str, variable: str = 'x',
                 lower_bound: Optional[float] = None,
                 upper_bound: Optional[float] = None) -> Dict[str, Any]:
        """Compute the integral of a function."""
        try:
            start_time = time.time()
            expr, var = self._parse_expression(expression, variable)
            
            if lower_bound is not None and upper_bound is not None:
                result = integrate(expr, (var, lower_bound, upper_bound))
            else:
                result = integrate(expr, var)
            
            exec_time = time.time() - start_time
            
            return {
                'success': True,
                'result': str(result),
                'latex': latex(result),
                'steps': self._get_step_explanation(
                    'integral', expr, result,
                    var=var, lower=lower_bound, upper=upper_bound
                ),
                'execution_time': f"{exec_time:.4f}"
            }
        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'execution_time': f"{0:.4f}"
            }
    
    def limit(self, expression: str, variable: str = 'x',
              point: str = '0', direction: str = 'both') -> Dict[str, Any]:
        """Compute the limit of a function."""
        try:
            start_time = time.time()
            expr, var = self._parse_expression(expression, variable)
            
            # Parse the point
            point_expr = parse_expr(point, local_dict=self.default_vars)
            
            # Determine direction
            dir_sign = None
            if direction == '+':
                dir_sign = '+'
            elif direction == '-':
                dir_sign = '-'
            
            result = limit(expr, var, point_expr, dir=dir_sign)
            exec_time = time.time() - start_time
            
            return {
                'success': True,
                'result': str(result),
                'latex': latex(result),
                'steps': self._get_step_explanation(
                    'limit', expr, result,
                    point=point, direction=direction
                ),
                'execution_time': f"{exec_time:.4f}"
            }
        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'execution_time': f"{0:.4f}"
            }
    
    def solve_equation(self, expression: str, variable: str = 'x') -> Dict[str, Any]:
        """Solve an equation."""
        try:
            start_time = time.time()
            expr, var = self._parse_expression(expression, variable)
            
            # Create equation: expr = 0
            eq = Eq(expr, 0)
            result = solve(eq, var)
            exec_time = time.time() - start_time
            
            result_str = str(result) if result else "No solutions found"
            result_latex = latex(result) if result else "\\text{No solutions}"
            
            return {
                'success': True,
                'result': result_str,
                'latex': result_latex,
                'steps': self._get_step_explanation('solve', expr, result),
                'execution_time': f"{exec_time:.4f}"
            }
        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'execution_time': f"{0:.4f}"
            }
    
    def expand_expr(self, expression: str) -> Dict[str, Any]:
        """Expand a mathematical expression."""
        try:
            start_time = time.time()
            expr, var = self._parse_expression(expression)
            result = expand(expr)
            exec_time = time.time() - start_time
            
            return {
                'success': True,
                'result': str(result),
                'latex': latex(result),
                'steps': self._get_step_explanation('expand', expr, result),
                'execution_time': f"{exec_time:.4f}"
            }
        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'execution_time': f"{0:.4f}"
            }
    
    def factor_expr(self, expression: str) -> Dict[str, Any]:
        """Factor a mathematical expression."""
        try:
            start_time = time.time()
            expr, var = self._parse_expression(expression)
            result = factor(expr)
            exec_time = time.time() - start_time
            
            return {
                'success': True,
                'result': str(result),
                'latex': latex(result),
                'steps': self._get_step_explanation('factor', expr, result),
                'execution_time': f"{exec_time:.4f}"
            }
        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'execution_time': f"{0:.4f}"
            }
    
    def series_expansion(self, expression: str, variable: str = 'x',
                         point: str = '0', order: int = 6) -> Dict[str, Any]:
        """Compute Taylor series expansion."""
        try:
            start_time = time.time()
            expr, var = self._parse_expression(expression, variable)
            point_expr = parse_expr(point, local_dict=self.default_vars)
            
            result = series(expr, var, point_expr, order)
            exec_time = time.time() - start_time
            
            return {
                'success': True,
                'result': str(result).replace('O(', ' + O('),
                'latex': latex(result),
                'steps': self._get_step_explanation(
                    'series', expr, result,
                    point=point, order=order
                ),
                'execution_time': f"{exec_time:.4f}"
            }
        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'execution_time': f"{0:.4f}"
            }
    
    def laplace_transform(self, expression: str, variable: str = 't') -> Dict[str, Any]:
        """Compute Laplace transform."""
        try:
            start_time = time.time()
            expr, var = self._parse_expression(expression, variable)
            
            # Use 's' as the transform variable
            s = symbols('s', complex=True)
            result = laplace_transform(expr, var, s)
            exec_time = time.time() - start_time
            
            # result is (F(s), convergence_condition)
            transform_result = result[0]
            
            return {
                'success': True,
                'result': str(transform_result),
                'latex': latex(transform_result),
                'steps': self._get_step_explanation(
                    'laplace', expr, transform_result,
                    var=var
                ),
                'execution_time': f"{exec_time:.4f}"
            }
        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'execution_time': f"{0:.4f}"
            }
    
    def inverse_laplace_transform(self, expression: str) -> Dict[str, Any]:
        """Compute inverse Laplace transform."""
        try:
            start_time = time.time()
            expr, var = self._parse_expression(expression, 's')
            
            # Use 't' as the time variable
            t = symbols('t', real=True)
            result = inverse_laplace_transform(expr, var, t)
            exec_time = time.time() - start_time
            
            return {
                'success': True,
                'result': str(result),
                'latex': latex(result),
                'steps': self._get_step_explanation(
                    'inverse_laplace', expr, result
                ),
                'execution_time': f"{exec_time:.4f}"
            }
        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'execution_time': f"{0:.4f}"
            }
    
    def fourier_transform(self, expression: str, variable: str = 't') -> Dict[str, Any]:
        """Compute Fourier transform."""
        try:
            start_time = time.time()
            expr, var = self._parse_expression(expression, variable)
            
            # Use 'omega' as the frequency variable
            omega = symbols('omega', real=True)
            result = fourier_transform(expr, var, omega)
            exec_time = time.time() - start_time
            
            return {
                'success': True,
                'result': str(result),
                'latex': latex(result),
                'steps': self._get_step_explanation(
                    'fourier', expr, result,
                    var=var
                ),
                'execution_time': f"{exec_time:.4f}"
            }
        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'execution_time': f"{0:.4f}"
            }
    
    def inverse_fourier_transform(self, expression: str) -> Dict[str, Any]:
        """Compute inverse Fourier transform."""
        try:
            start_time = time.time()
            expr, var = self._parse_expression(expression, 'omega')
            
            # Use 't' as the time variable
            t = symbols('t', real=True)
            result = inverse_fourier_transform(expr, var, t)
            exec_time = time.time() - start_time
            
            return {
                'success': True,
                'result': str(result),
                'latex': latex(result),
                'steps': self._get_step_explanation(
                    'inverse_fourier', expr, result
                ),
                'execution_time': f"{exec_time:.4f}"
            }
        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'execution_time': f"{0:.4f}"
            }
    
    def matrix_operation(self, matrix_a: List[List[float]],
                         operation: str,
                         matrix_b: Optional[List[List[float]]] = None) -> Dict[str, Any]:
        """Perform matrix operations."""
        try:
            start_time = time.time()
            
            # Convert to SymPy Matrix
            A = Matrix(matrix_a)
            
            if operation == 'transpose':
                result = A.T
            elif operation == 'determinant':
                result = A.det()
            elif operation == 'inverse':
                result = A.inv()
            elif operation == 'eigenvalues':
                result = A.eigenvals()
            elif operation == 'eigenvectors':
                result = A.eigenvects()
            elif operation == 'rank':
                result = A.rank()
            elif operation == 'trace':
                result = A.trace()
            elif operation == 'add' and matrix_b:
                B = Matrix(matrix_b)
                result = A + B
            elif operation == 'subtract' and matrix_b:
                B = Matrix(matrix_b)
                result = A - B
            elif operation == 'multiply' and matrix_b:
                B = Matrix(matrix_b)
                result = A * B
            else:
                raise ValueError(f"Unsupported matrix operation: {operation}")
            
            exec_time = time.time() - start_time
            
            return {
                'success': True,
                'result': str(result),
                'latex': latex(result),
                'steps': self._get_step_explanation('matrix', A, result),
                'execution_time': f"{exec_time:.4f}"
            }
        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'execution_time': f"{0:.4f}"
            }
    
    def jacobian_matrix(self, functions: List[str],
                        variables: List[str]) -> Dict[str, Any]:
        """Compute Jacobian matrix for a system of functions."""
        try:
            start_time = time.time()
            
            # Parse all functions and variables
            funcs = []
            for func_str in functions:
                expr, _ = self._parse_expression(func_str)
                funcs.append(expr)
            
            vars_list = []
            for var_str in variables:
                var = self.default_vars.get(var_str)
                if var is None:
                    var = symbols(var_str)
                vars_list.append(var)
            
            # Compute Jacobian
            result = jacobian(funcs, vars_list)
            exec_time = time.time() - start_time
            
            return {
                'success': True,
                'result': str(result),
                'latex': latex(result),
                'steps': self._get_step_explanation('jacobian', funcs, result),
                'execution_time': f"{exec_time:.4f}"
            }
        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'execution_time': f"{0:.4f}"
            }
    
    def hessian_matrix(self, expression: str,
                       variables: List[str]) -> Dict[str, Any]:
        """Compute Hessian matrix of a scalar function."""
        try:
            start_time = time.time()
            
            expr, _ = self._parse_expression(expression)
            
            vars_list = []
            for var_str in variables:
                var = self.default_vars.get(var_str)
                if var is None:
                    var = symbols(var_str)
                vars_list.append(var)
            
            # Compute Hessian
            result = hessian(expr, vars_list)
            exec_time = time.time() - start_time
            
            return {
                'success': True,
                'result': str(result),
                'latex': latex(result),
                'steps': self._get_step_explanation('hessian', expr, result),
                'execution_time': f"{exec_time:.4f}"
            }
        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'execution_time': f"{0:.4f}"
            }
    
    def solve_ode(self, expression: str, variable: str = 'x',
                  function: str = 'y') -> Dict[str, Any]:
        """Solve ordinary differential equation."""
        try:
            start_time = time.time()
            
            # Parse the ODE
            var = self.default_vars.get(variable)
            if var is None:
                var = symbols(variable)
            
            f = Function(function)(var)
            
            # Parse the expression as an equation
            expr, _ = self._parse_expression(expression)
            
            # Create equation: expr = 0
            eq = Eq(expr, 0)
            
            # Try to solve the ODE
            result = dsolve(eq, f)
            exec_time = time.time() - start_time
            
            return {
                'success': True,
                'result': str(result),
                'latex': latex(result),
                'steps': self._get_step_explanation('ode', expr, result),
                'execution_time': f"{exec_time:.4f}"
            }
        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'execution_time': f"{0:.4f}"
            }
    
    def partial_derivative(self, expression: str, variable: str = 'x',
                           order: int = 1, variables: List[str] = None) -> Dict[str, Any]:
        """Compute partial derivative."""
        try:
            start_time = time.time()
            
            expr, var = self._parse_expression(expression, variable)
            
            # If variables are specified, differentiate with respect to all of them
            if variables:
                vars_list = []
                for var_str in variables:
                    v = self.default_vars.get(var_str)
                    if v is None:
                        v = symbols(var_str)
                    vars_list.append(v)
                
                result = expr
                for v in vars_list:
                    result = diff(result, v)
            else:
                result = diff(expr, var, order)
            
            exec_time = time.time() - start_time
            
            return {
                'success': True,
                'result': str(result),
                'latex': latex(result),
                'steps': self._get_step_explanation(
                    'partial_derivative', expr, result,
                    var=var, order=order
                ),
                'execution_time': f"{exec_time:.4f}"
            }
        except Exception as e:
            return {
                'success': False,
                'error': str(e),
                'execution_time': f"{0:.4f}"
            }


# Singleton instance
solver = CalculusSolver()


def get_solver() -> CalculusSolver:
    """Get the singleton solver instance."""
    return solver